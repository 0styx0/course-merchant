import { Injectable } from "@nestjs/common";
import { Temporal } from "@js-temporal/polyfill";
import { and } from "@prisma/orm-postgres/orm-client";

import type { DbScope } from "types.js";

export type AdminCustomerRepositoryModel = {
  id: string;
  name: string;
  email: string;
  // when the newest checkout started; null when the customer never started one
  latestCheckoutStartedAt: Temporal.Instant | null;
  // when the customer asked to stop bulk email; null while subscribed
  bulkEmailUnsubscribedAt: Temporal.Instant | null;
  // newest enrollment first, including enrollments in deleted courses
  enrollments: {
    // when access was last granted
    purchasedAt: Temporal.Instant;
    revokedAt: Temporal.Instant | null;
    suspendedAt: Temporal.Instant | null;
    course: { id: string; title: string };
  }[];
};

type CustomerWithLatestPayment = Omit<
  AdminCustomerRepositoryModel,
  "latestCheckoutStartedAt"
> & {
  payments: { createdAt: Temporal.Instant }[];
};

@Injectable()
export class AdminCustomersRepository {
  /**
   * Returns every customer, newest first, with their latest checkout time,
   * their bulk-email unsubscribe time and all their enrollments.
   */
  async findAllCustomersWithEnrollments(
    scope: DbScope,
  ): Promise<AdminCustomerRepositoryModel[]> {
    const customers = await scope.orm.public.Customer.select(
      "id",
      "name",
      "email",
      "bulkEmailUnsubscribedAt",
    )
      .include("payments", (payments) =>
        payments
          .select("createdAt")
          .orderBy((payment) => payment.createdAt.desc())
          .limit(1),
      )
      .include("enrollments", (enrollments) =>
        enrollments
          .select("purchasedAt", "revokedAt", "suspendedAt")
          .include("course", (course) => course.select("id", "title"))
          .orderBy((enrollment) => enrollment.purchasedAt.desc()),
      )
      .orderBy([
        (customer) => customer.createdAt.desc(),
        (customer) => customer.id.desc(),
      ])
      .all();

    return customers.map(toAdminCustomerModel);
  }

  async customerExists(scope: DbScope, customerId: string): Promise<boolean> {
    const customer = await scope.orm.public.Customer.select("id")
      .where((row) => row.id.eq(customerId))
      .first();

    return customer !== null;
  }

  /**
   * Stamps the time the customer unsubscribed from bulk email. A customer who
   * already unsubscribed keeps their first time, because the condition is part
   * of the `UPDATE` itself.
   */
  async setBulkEmailUnsubscribedAt(
    scope: DbScope,
    unsubscription: { customerId: string; now: Temporal.Instant },
  ): Promise<void> {
    await scope.orm.public.Customer.where((customer) =>
      and(
        customer.id.eq(unsubscription.customerId),
        customer.bulkEmailUnsubscribedAt.isNull(),
      ),
    ).updateAndCount({ bulkEmailUnsubscribedAt: unsubscription.now });
  }

  async clearBulkEmailUnsubscribedAt(
    scope: DbScope,
    customerId: string,
  ): Promise<void> {
    await scope.orm.public.Customer.where((customer) =>
      customer.id.eq(customerId),
    ).updateAndCount({ bulkEmailUnsubscribedAt: null });
  }
}

// the ORM returns the latest payment as a list of at most one
function toAdminCustomerModel({
  payments,
  ...customer
}: CustomerWithLatestPayment): AdminCustomerRepositoryModel {
  return {
    ...customer,
    latestCheckoutStartedAt: payments[0]?.createdAt ?? null,
  };
}
