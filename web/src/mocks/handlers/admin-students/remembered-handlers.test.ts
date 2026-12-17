// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import type { AdminCustomer } from "@/lib/types";

import { adminCustomers } from "../../fixtures/admin-students";
import { MOCK_API_BASE_URL } from "../../mock-api";
import { server } from "../../server";
import { makeRememberedListHandler } from "./list-customers-as-admin";
import { makeRememberedCustomers } from "./remembered-customers";
import {
  makeRememberedResubscribeHandler,
  resubscribeCustomerToBulkEmailHandlers,
} from "./resubscribe-customer-to-bulk-email";
import {
  makeRememberedUnsubscribeHandler,
  unsubscribeCustomerFromBulkEmailHandlers,
} from "./unsubscribe-customer-from-bulk-email";

const unknownCustomerId = "00000000-0000-4000-8000-000000000000";
const customersUrl = `${MOCK_API_BASE_URL}/v1/admin/customers`;
const [subscribedCustomer] = adminCustomers;
const unsubscribedCustomer = adminCustomers.find(
  (customer) => customer.bulkEmailUnsubscribedAt !== null,
)!;

function useRememberedHandlers() {
  const store = makeRememberedCustomers();
  server.use(
    makeRememberedListHandler(store),
    makeRememberedUnsubscribeHandler(store),
    makeRememberedResubscribeHandler(store),
  );
}

function unsubscriptionUrl(customerId: string) {
  return `${customersUrl}/${customerId}/bulk-email-unsubscription`;
}

function unsubscribe(customerId: string) {
  return fetch(unsubscriptionUrl(customerId), { method: "POST" });
}

function resubscribe(customerId: string) {
  return fetch(unsubscriptionUrl(customerId), { method: "DELETE" });
}

async function findListedCustomer(customerId: string) {
  const body: { customers: AdminCustomer[] } = await (
    await fetch(customersUrl)
  ).json();
  return body.customers.find((customer) => customer.id === customerId);
}

const notFoundBody = {
  title: "Customer not found",
  detail: `No customer exists with ID ${unknownCustomerId}.`,
  code: "CUSTOMER_NOT_FOUND",
};

describe("remembered customer handlers", () => {
  it("lists an unsubscribed customer with their unsubscribe time", async () => {
    useRememberedHandlers();

    const response = await unsubscribe(subscribedCustomer.id);

    expect(response.status).toBe(204);
    const listed = await findListedCustomer(subscribedCustomer.id);
    expect(listed?.bulkEmailUnsubscribedAt).toBe(new Date().toISOString());
  });

  it("answers 204 and keeps the first time when unsubscribing again", async () => {
    useRememberedHandlers();
    const firstUnsubscribedAt = new Date().toISOString();
    await unsubscribe(subscribedCustomer.id);
    vi.setSystemTime(Date.now() + 60 * 60 * 1000);

    const response = await unsubscribe(subscribedCustomer.id);

    expect(response.status).toBe(204);
    const listed = await findListedCustomer(subscribedCustomer.id);
    expect(listed?.bulkEmailUnsubscribedAt).toBe(firstUnsubscribedAt);
  });

  it("lists a resubscribed customer with no unsubscribe time", async () => {
    useRememberedHandlers();

    const response = await resubscribe(unsubscribedCustomer.id);

    expect(response.status).toBe(204);
    const listed = await findListedCustomer(unsubscribedCustomer.id);
    expect(listed?.bulkEmailUnsubscribedAt).toBeNull();
  });

  it.each([
    ["unsubscribe", unsubscribe],
    ["resubscribe", resubscribe],
  ])(
    "answers %s for an unknown customer with a 404 problem",
    async (_name, send) => {
      useRememberedHandlers();

      const response = await send(unknownCustomerId);

      expect(response.status).toBe(404);
      expect(await response.json()).toEqual(notFoundBody);
    },
  );
});

describe.each([
  ["unsubscribe", unsubscribeCustomerFromBulkEmailHandlers, unsubscribe],
  ["resubscribe", resubscribeCustomerToBulkEmailHandlers, resubscribe],
])("%s's fixed scenarios", (_name, handlers, send) => {
  it("answers success with 204", async () => {
    server.use(handlers.success);

    const response = await send(subscribedCustomer.id);

    expect(response.status).toBe(204);
  });

  it("answers notFound with a 404 problem naming the customer", async () => {
    server.use(handlers.notFound);

    const response = await send(unknownCustomerId);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual(notFoundBody);
  });

  it("answers error with a 500 problem", async () => {
    server.use(handlers.error);

    const response = await send(subscribedCustomer.id);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      title: "Internal server error",
      detail:
        "We couldn't update this student right now. Please try again later.",
      code: "INTERNAL_SERVER_ERROR",
    });
  });
});
