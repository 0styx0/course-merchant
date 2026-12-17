import { describe, expect, it, vi } from "vitest";

import {
  AdminCustomersRepository,
  type AdminCustomerRepositoryModel,
} from "@/admin-customers/admin-customers.repository.js";
import { AdminCustomersService } from "@/admin-customers/admin-customers.service.js";
import { DatabaseClock } from "@/prisma/database-clock.js";
import {
  asDependency,
  fakePrisma,
  instant,
  type MockMethods,
} from "@/test/test-helpers.js";

const customerId = "8b0e1f5c-0000-4000-8000-000000000002";
const now = instant("2026-11-01T12:00:00Z");

function makeService(
  customers: AdminCustomerRepositoryModel[],
  isCustomerFound = true,
) {
  const { prisma, db, tx } = fakePrisma();
  const repository: MockMethods<
    AdminCustomersRepository,
    | "findAllCustomersWithEnrollments"
    | "customerExists"
    | "setBulkEmailUnsubscribedAt"
    | "clearBulkEmailUnsubscribedAt"
  > = {
    findAllCustomersWithEnrollments: vi
      .fn<AdminCustomersRepository["findAllCustomersWithEnrollments"]>()
      .mockResolvedValue(customers),
    customerExists: vi
      .fn<AdminCustomersRepository["customerExists"]>()
      .mockResolvedValue(isCustomerFound),
    setBulkEmailUnsubscribedAt: vi
      .fn<AdminCustomersRepository["setBulkEmailUnsubscribedAt"]>()
      .mockResolvedValue(undefined),
    clearBulkEmailUnsubscribedAt: vi
      .fn<AdminCustomersRepository["clearBulkEmailUnsubscribedAt"]>()
      .mockResolvedValue(undefined),
  };
  const clock: MockMethods<DatabaseClock, "now"> = {
    now: vi.fn<DatabaseClock["now"]>().mockResolvedValue(now),
  };

  return {
    db,
    tx,
    clock,
    repository,
    service: new AdminCustomersService(
      prisma,
      asDependency(repository),
      asDependency<DatabaseClock>(clock),
    ),
  };
}

const ada: AdminCustomerRepositoryModel = {
  id: "8b0e1f5c-0000-4000-8000-000000000001",
  name: "Ada Lovelace",
  email: "ada@example.com",
  latestCheckoutStartedAt: instant("2026-09-29T15:00:00Z"),
  bulkEmailUnsubscribedAt: instant("2026-10-03T09:00:00Z"),
  enrollments: [
    {
      purchasedAt: instant("2026-09-29T15:05:00Z"),
      revokedAt: instant("2026-10-01T09:00:00Z"),
      suspendedAt: instant("2026-10-02T09:00:00Z"),
      course: {
        id: "8b0e1f5c-0000-4000-8000-0000000000c1",
        title: "React Fundamentals",
      },
    },
  ],
};

describe("AdminCustomersService.listCustomers", () => {
  it("reads the customers from the repository with the database scope", async () => {
    const { service, repository, db } = makeService([ada]);

    await service.listCustomers();

    expect(repository.findAllCustomersWithEnrollments).toHaveBeenCalledWith(db);
  });

  it("sends each course title as the course name and every time in UTC", async () => {
    const { service } = makeService([ada]);

    await expect(service.listCustomers()).resolves.toEqual({
      customers: [
        {
          id: ada.id,
          name: "Ada Lovelace",
          email: "ada@example.com",
          latestCheckoutStartedAt: "2026-09-29T15:00:00Z",
          bulkEmailUnsubscribedAt: "2026-10-03T09:00:00Z",
          enrollments: [
            {
              course: {
                id: "8b0e1f5c-0000-4000-8000-0000000000c1",
                name: "React Fundamentals",
              },
              enrolledAt: "2026-09-29T15:05:00Z",
              revokedAt: "2026-10-01T09:00:00Z",
              suspendedAt: "2026-10-02T09:00:00Z",
            },
          ],
        },
      ],
    });
  });

  it("keeps missing times null", async () => {
    const { service } = makeService([
      {
        ...ada,
        latestCheckoutStartedAt: null,
        bulkEmailUnsubscribedAt: null,
        enrollments: [
          { ...ada.enrollments[0], revokedAt: null, suspendedAt: null },
        ],
      },
    ]);

    const { customers } = await service.listCustomers();

    expect(customers[0]).toMatchObject({
      latestCheckoutStartedAt: null,
      bulkEmailUnsubscribedAt: null,
      enrollments: [{ revokedAt: null, suspendedAt: null }],
    });
  });

  it("answers an empty list when there are no customers", async () => {
    const { service } = makeService([]);

    await expect(service.listCustomers()).resolves.toEqual({
      customers: [],
    });
  });
});

describe("AdminCustomersService bulk email subscription", () => {
  it("stamps the unsubscribe time from the database clock inside the transaction", async () => {
    const { service, repository, tx, clock } = makeService([]);

    expect(await service.unsubscribeFromBulkEmail(customerId)).toBe("updated");
    expect(clock.now).toHaveBeenCalledWith(tx);
    expect(repository.customerExists).toHaveBeenCalledWith(tx, customerId);
    expect(repository.setBulkEmailUnsubscribedAt).toHaveBeenCalledWith(tx, {
      customerId,
      now,
    });
  });

  it("clears the unsubscribe time inside the transaction", async () => {
    const { service, repository, tx } = makeService([]);

    expect(await service.resubscribeToBulkEmail(customerId)).toBe("updated");
    expect(repository.clearBulkEmailUnsubscribedAt).toHaveBeenCalledWith(
      tx,
      customerId,
    );
  });

  it("answers not_found and writes nothing for an unknown customer", async () => {
    const { service, repository, tx } = makeService([], false);

    expect(await service.unsubscribeFromBulkEmail(customerId)).toBe(
      "not_found",
    );
    expect(await service.resubscribeToBulkEmail(customerId)).toBe("not_found");
    expect(repository.customerExists).toHaveBeenCalledWith(tx, customerId);
    expect(repository.setBulkEmailUnsubscribedAt).not.toHaveBeenCalled();
    expect(repository.clearBulkEmailUnsubscribedAt).not.toHaveBeenCalled();
  });
});
