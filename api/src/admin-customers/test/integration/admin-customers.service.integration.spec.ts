import { describe, expect, it } from "vitest";

import { AdminCustomersRepository } from "@/admin-customers/admin-customers.repository.js";
import { AdminCustomersService } from "@/admin-customers/admin-customers.service.js";
import { DatabaseClock } from "@/prisma/database-clock.js";
import { db } from "@/prisma/db.js";
import { PrismaService } from "@/prisma/prisma.service.js";
import { createCustomer } from "@/test/course-fixtures.js";
import { instant } from "@/test/test-helpers.js";

describe("AdminCustomersService bulk email subscription (integration)", () => {
  const service = new AdminCustomersService(
    new PrismaService(),
    new AdminCustomersRepository(),
    new DatabaseClock(),
  );
  const unknownId = "123e4567-e89b-12d3-a456-426614174000";

  async function findUnsubscribedAt(customerId: string) {
    const customer = await db.orm.public.Customer.where((row) =>
      row.id.eq(customerId),
    ).first();

    return customer?.bulkEmailUnsubscribedAt;
  }

  it("unsubscribes a customer with no enrollment at a time no earlier than the request", async () => {
    const customer = await createCustomer({});
    const before = await new DatabaseClock().now(db);

    expect(await service.unsubscribeFromBulkEmail(customer.id)).toBe("updated");

    const stamped = await findUnsubscribedAt(customer.id);

    expect(stamped?.epochMilliseconds).toBeGreaterThanOrEqual(
      before.epochMilliseconds,
    );
  });

  it("keeps the first unsubscribe time when called again", async () => {
    const first = instant("2026-11-01T12:00:00.000Z");
    const customer = await createCustomer({ bulkEmailUnsubscribedAt: first });

    expect(await service.unsubscribeFromBulkEmail(customer.id)).toBe("updated");
    expect(await findUnsubscribedAt(customer.id)).toEqual(first);
  });

  it("clears the time when resubscribing", async () => {
    const customer = await createCustomer({
      bulkEmailUnsubscribedAt: instant("2026-11-01T12:00:00.000Z"),
    });

    expect(await service.resubscribeToBulkEmail(customer.id)).toBe("updated");
    expect(await findUnsubscribedAt(customer.id)).toBeNull();
  });

  it("changes nothing when resubscribing a customer who never unsubscribed", async () => {
    const customer = await createCustomer({});

    expect(await service.resubscribeToBulkEmail(customer.id)).toBe("updated");
    expect(await findUnsubscribedAt(customer.id)).toBeNull();
  });

  it("answers not_found for an unknown customer", async () => {
    expect(await service.unsubscribeFromBulkEmail(unknownId)).toBe("not_found");
    expect(await service.resubscribeToBulkEmail(unknownId)).toBe("not_found");
  });
});
