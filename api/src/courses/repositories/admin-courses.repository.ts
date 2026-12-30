import { Injectable } from "@nestjs/common";
import { Temporal } from "temporal-polyfill";
import { and } from "@prisma/orm-postgres/orm-client";

import { Models } from "@/prisma/contract.js";
import type { DbScope } from "types.js";
import { latestStatusIsNot } from "../course-visibility.js";

export type CourseRepositoryModelAdmin = {
  id: string;
  title: string;
  summary: string;
  description: Models.public_Course["description"];
  contentUrl: string;
  startsAt: Temporal.Instant;
  endsAt: Temporal.Instant;
  timeZone: string;
  prices: {
    id: string;
    amount: number;
    currency: string;
    effectiveAt: Temporal.Instant;
  }[];
  statuses: {
    name: Models.public_CourseStatus["name"];
    changedAt: Temporal.Instant;
  }[];
  // never the bytes. null until an image is uploaded
  image: { updatedAt: Temporal.Instant } | null;
  enrollments: {
    // when access was last granted
    purchasedAt: Temporal.Instant;
    revokedAt: Temporal.Instant | null;
    suspendedAt: Temporal.Instant | null;
    customer: {
      id: string;
      name: string;
      email: string;
    };
    // only the newest email, so empty when none was queued. The ORM types a
    // nested to-one include as nullable, although the link always has its email
    emails: {
      email: {
        kind: Models.public_EmailOutbox["kind"];
        status: Models.public_EmailOutbox["status"];
      } | null;
    }[];
    // null for free courses
    payment: {
      status: Models.public_Payment["status"];
      amount: number;
      currency: string;
      paidAt: Models.public_Payment["paidAt"];
    } | null;
  }[];
};

export type CourseRepositoryCreateInput = {
  title: string;
  summary: string;
  description: Models.public_Course["description"];
  contentUrl: string;
  startsAt: Temporal.Instant;
  endsAt: Temporal.Instant;
  timeZone: string;
  initialStatus: Models.public_CourseStatus["name"];
  prices: {
    amount: number;
    currency: string;
    effectiveAt: Temporal.Instant;
  }[];
};

export type CourseRepositoryUpdateInput = {
  title: string;
  summary: string;
  description: Models.public_Course["description"];
  contentUrl: string;
  startsAt: Temporal.Instant;
  endsAt: Temporal.Instant;
  timeZone: string;
  // only set when the status changed, so the log records real transitions
  nextStatus: Models.public_CourseStatus["name"] | null;
  newPrices: {
    amount: number;
    currency: string;
    effectiveAt: Temporal.Instant;
  }[];
  deletePriceIds: string[];
  // prices in effect at this instant are never deleted
  now: Temporal.Instant;
};

type CourseDelegate = DbScope["orm"]["public"]["Course"];

@Injectable()
export class AdminCoursesRepository {
  /**
   * Builds the shared query for admin course details.
   * Includes all prices, the latest status, the image's `updatedAt` (never
   * its bytes), and enrollment details.
   */
  private adminCourseDetailsQuery(course: CourseDelegate) {
    return course
      .include("prices", (prices) =>
        prices.orderBy((price) => price.effectiveAt.asc()),
      )
      .include("statuses", (statuses) =>
        statuses
          .select("name", "changedAt")
          .orderBy((status) => status.changedAt.desc())
          .limit(1),
      )
      .include("image", (image) => image.select("updatedAt"))
      .include("enrollments", (enrollments) =>
        enrollments
          .include("customer")
          .include("payment")
          .include("emails", (links) =>
            links
              .include("email", (email) => email.select("kind", "status"))
              .orderBy((link) => link.email.createdAt.desc())
              .limit(1),
          ),
      );
  }

  /**
   * Returns the admin course details, including only the latest status.
   */
  findCourseDetailsByIdAdmin(
    scope: DbScope,
    courseId: string,
  ): Promise<CourseRepositoryModelAdmin | null> {
    return this.adminCourseDetailsQuery(scope.orm.public.Course)
      .where((course) => course.id.eq(courseId))
      .first();
  }

  async courseExists(scope: DbScope, courseId: string): Promise<boolean> {
    const course = await scope.orm.public.Course.select("id")
      .where((candidate) => candidate.id.eq(courseId))
      .first();

    return course !== null;
  }

  async findAllCourseDetailsAdmin(
    scope: DbScope,
  ): Promise<CourseRepositoryModelAdmin[]> {
    return await this.adminCourseDetailsQuery(scope.orm.public.Course)
      .where(latestStatusIsNot("deleted"))
      .orderBy((course) => course.startsAt.desc())
      .all();
  }

  async createCourse(
    scope: DbScope,
    input: CourseRepositoryCreateInput,
  ): Promise<CourseRepositoryModelAdmin> {
    const course = await scope.orm.public.Course.create({
      ...courseFields(input),

      statuses: (statuses) =>
        statuses.create({
          name: input.initialStatus,
        }),

      prices: (prices) => prices.create(input.prices.map(priceFields)),
    });

    return this.loadCourseOrThrow(scope, course.id);
  }

  /**
   * Overwrites the course details, replaces future prices and appends the
   * status. Returns null when the course does not exist.
   */
  async updateCourse(
    scope: DbScope,
    courseId: string,
    input: CourseRepositoryUpdateInput,
  ): Promise<CourseRepositoryModelAdmin | null> {
    const course = await scope.orm.public.Course.where((candidate) =>
      candidate.id.eq(courseId),
    ).updateFirst(courseFields(input));

    if (!course) {
      return null;
    }

    await this.replacePrices(scope, courseId, input);
    await this.appendStatus(scope, courseId, input.nextStatus);

    return this.loadCourseOrThrow(scope, courseId);
  }

  // delete before inserting, so a replaced price can reuse its effectiveAt
  private async replacePrices(
    scope: DbScope,
    courseId: string,
    input: CourseRepositoryUpdateInput,
  ) {
    await this.deleteFuturePrices(scope, courseId, input);
    await this.insertPrices(scope, courseId, input.newPrices);
  }

  private async deleteFuturePrices(
    scope: DbScope,
    courseId: string,
    input: CourseRepositoryUpdateInput,
  ) {
    if (input.deletePriceIds.length === 0) {
      return;
    }

    await scope.orm.public.CoursePrice.where((price) =>
      and(
        price.courseId.eq(courseId),
        price.id.in(input.deletePriceIds),
        price.effectiveAt.gt(input.now),
      ),
    ).deleteAndCount();
  }

  private async insertPrices(
    scope: DbScope,
    courseId: string,
    prices: CourseRepositoryUpdateInput["newPrices"],
  ) {
    if (prices.length === 0) {
      return;
    }

    await scope.orm.public.CoursePrice.createAndCount(
      prices.map((price) => ({ courseId, ...priceFields(price) })),
    );
  }

  private async appendStatus(
    scope: DbScope,
    courseId: string,
    name: CourseRepositoryUpdateInput["nextStatus"],
  ) {
    if (!name) {
      return;
    }

    await scope.orm.public.CourseStatus.create({ courseId, name });
  }

  private async loadCourseOrThrow(
    scope: DbScope,
    courseId: string,
  ): Promise<CourseRepositoryModelAdmin> {
    const course = await this.findCourseDetailsByIdAdmin(scope, courseId);

    if (!course) {
      // throwing rolls back the caller's transaction
      throw new Error(`Course ${courseId} could not be loaded.`);
    }

    return course;
  }
}

// the price columns that create and update both write
function priceFields(price: CourseRepositoryCreateInput["prices"][number]) {
  return {
    amount: price.amount,
    currency: price.currency,
    effectiveAt: price.effectiveAt,
  };
}

// the columns that create and update both write on the course row
function courseFields(
  input: CourseRepositoryCreateInput | CourseRepositoryUpdateInput,
) {
  return {
    title: input.title,
    summary: input.summary,
    description: input.description,
    contentUrl: input.contentUrl,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    timeZone: input.timeZone,
  };
}
