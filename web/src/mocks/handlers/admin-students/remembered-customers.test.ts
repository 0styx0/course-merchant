import { describe, expect, it, vi } from "vitest";

import { adminCustomers } from "../../fixtures/admin-students";
import { makeRememberedCustomers } from "./remembered-customers";

const unknownCustomerId = "00000000-0000-4000-8000-000000000000";
const firstUnsubscribedAt = new Date("2026-11-20T10:00:00Z");
const laterUnsubscribedAt = new Date("2026-11-21T10:00:00Z");
const [subscribedCustomer] = adminCustomers;
const unsubscribedCustomer = adminCustomers.find(
  (customer) => customer.bulkEmailUnsubscribedAt !== null,
)!;

function findStoredCustomer(
  store: ReturnType<typeof makeRememberedCustomers>,
  customerId: string,
) {
  return store.current().find((customer) => customer.id === customerId);
}

describe("makeRememberedCustomers", () => {
  it("starts with the sample customers", () => {
    expect(makeRememberedCustomers().current()).toEqual(adminCustomers);
  });

  it("starts with the customers it is given", () => {
    const startCustomers = [unsubscribedCustomer];

    expect(makeRememberedCustomers(startCustomers).current()).toEqual(
      startCustomers,
    );
  });

  it("stamps the time on a customer it unsubscribes", () => {
    vi.setSystemTime(firstUnsubscribedAt);
    const store = makeRememberedCustomers();

    expect(store.unsubscribe(subscribedCustomer.id)).toBe(true);
    expect(
      findStoredCustomer(store, subscribedCustomer.id)?.bulkEmailUnsubscribedAt,
    ).toBe(firstUnsubscribedAt.toISOString());
  });

  it("keeps the first time when it unsubscribes a customer again", () => {
    const store = makeRememberedCustomers();
    vi.setSystemTime(firstUnsubscribedAt);
    store.unsubscribe(subscribedCustomer.id);
    vi.setSystemTime(laterUnsubscribedAt);

    expect(store.unsubscribe(subscribedCustomer.id)).toBe(true);
    expect(
      findStoredCustomer(store, subscribedCustomer.id)?.bulkEmailUnsubscribedAt,
    ).toBe(firstUnsubscribedAt.toISOString());
  });

  it("leaves the other customers as they were when it unsubscribes one", () => {
    const store = makeRememberedCustomers();

    store.unsubscribe(subscribedCustomer.id);

    expect(store.current().slice(1)).toEqual(adminCustomers.slice(1));
  });

  it("returns false and changes nothing when it unsubscribes an unknown id", () => {
    const store = makeRememberedCustomers();

    expect(store.unsubscribe(unknownCustomerId)).toBe(false);
    expect(store.current()).toEqual(adminCustomers);
  });

  it("clears the time on a customer it resubscribes", () => {
    const store = makeRememberedCustomers();

    expect(store.resubscribe(unsubscribedCustomer.id)).toBe(true);
    expect(
      findStoredCustomer(store, unsubscribedCustomer.id)
        ?.bulkEmailUnsubscribedAt,
    ).toBeNull();
  });

  it("keeps a never-unsubscribed customer's time empty when it resubscribes them", () => {
    const store = makeRememberedCustomers();

    expect(store.resubscribe(subscribedCustomer.id)).toBe(true);
    expect(store.current()).toEqual(adminCustomers);
  });

  it("returns false and changes nothing when it resubscribes an unknown id", () => {
    const store = makeRememberedCustomers();

    expect(store.resubscribe(unknownCustomerId)).toBe(false);
    expect(store.current()).toEqual(adminCustomers);
  });
});
