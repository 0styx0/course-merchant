import { Inject, Injectable } from "@nestjs/common";

import {
  formatOptionalDate,
  toEnrollmentTimesResponse,
} from "@/enrollments/enrollment-times-response.js";
import { DatabaseClock, type ClockScope } from "@/prisma/database-clock.js";
import { PrismaService } from "@/prisma/prisma.service.js";
import type { DbScope, ListAdminCustomersResponse } from "types.js";
import {
  AdminCustomersRepository,
  type AdminCustomerRepositoryModel,
} from "./admin-customers.repository.js";

export type BulkEmailSubscriptionOutcome = "updated" | "not_found";

type AdminCustomerResponse = ListAdminCustomersResponse["customers"][number];
type AdminCustomerEnrollmentResponse =
  AdminCustomerResponse["enrollments"][number];

/**
 * Lists every customer for the admin, with times in UTC and each course's
 * stored title as its name, and switches a customer's bulk email on or off.
 */
@Injectable()
export class AdminCustomersService {
  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService,
    @Inject(AdminCustomersRepository)
    private readonly adminCustomersRepository: AdminCustomersRepository,
    @Inject(DatabaseClock)
    private readonly clock: DatabaseClock,
  ) {}

  async listCustomers(): Promise<ListAdminCustomersResponse> {
    const customers =
      await this.adminCustomersRepository.findAllCustomersWithEnrollments(
        this.prisma.db,
      );

    return { customers: customers.map(toAdminCustomerResponse) };
  }

  /**
   * Stops bulk email to the customer, whether or not they have enrolled. A
   * repeat call keeps the first unsubscribe time.
   */
  async unsubscribeFromBulkEmail(
    customerId: string,
  ): Promise<BulkEmailSubscriptionOutcome> {
    return this.changeExistingCustomer(customerId, async (tx) =>
      this.adminCustomersRepository.setBulkEmailUnsubscribedAt(tx, {
        customerId,
        now: await this.clock.now(tx),
      }),
    );
  }

  /** Allows bulk email to the customer again; a customer who never unsubscribed stays as they are. */
  async resubscribeToBulkEmail(
    customerId: string,
  ): Promise<BulkEmailSubscriptionOutcome> {
    return this.changeExistingCustomer(customerId, (tx) =>
      this.adminCustomersRepository.clearBulkEmailUnsubscribedAt(
        tx,
        customerId,
      ),
    );
  }

  /** Runs the write in one transaction with the existence check, and writes nothing for an unknown customer. */
  private async changeExistingCustomer(
    customerId: string,
    writeChange: (tx: DbScope & ClockScope) => Promise<void>,
  ): Promise<BulkEmailSubscriptionOutcome> {
    return this.prisma.db.transaction(async (tx) => {
      if (
        !(await this.adminCustomersRepository.customerExists(tx, customerId))
      ) {
        return "not_found";
      }

      await writeChange(tx);

      return "updated";
    });
  }
}

function toAdminCustomerResponse(
  customer: AdminCustomerRepositoryModel,
): AdminCustomerResponse {
  return {
    id: customer.id,
    name: customer.name,
    email: customer.email,
    latestCheckoutStartedAt: formatOptionalDate(
      customer.latestCheckoutStartedAt,
    ),
    bulkEmailUnsubscribedAt: formatOptionalDate(
      customer.bulkEmailUnsubscribedAt,
    ),
    enrollments: customer.enrollments.map(toAdminCustomerEnrollmentResponse),
  };
}

function toAdminCustomerEnrollmentResponse(
  enrollment: AdminCustomerRepositoryModel["enrollments"][number],
): AdminCustomerEnrollmentResponse {
  return {
    course: { id: enrollment.course.id, name: enrollment.course.title },
    ...toEnrollmentTimesResponse(enrollment),
  };
}
