import type { AdminCustomer } from "@/lib/types";

import { adminCustomers } from "../../fixtures/admin-students";

type BulkEmailUnsubscribedAt = AdminCustomer["bulkEmailUnsubscribedAt"];

function hasId(customer: AdminCustomer, customerId: string) {
  return customer.id === customerId;
}

function stampUnlessUnsubscribed(customer: AdminCustomer) {
  return customer.bulkEmailUnsubscribedAt ?? new Date().toISOString();
}

/**
 * Makes a store holding the admin's customer list that the list, unsubscribe
 * and resubscribe handlers share, so an unsubscribe shows in the next list. It
 * starts with the given customers, or the sample customers.
 */
export function makeRememberedCustomers(
  startCustomers: AdminCustomer[] = adminCustomers,
) {
  let storedCustomers = startCustomers;

  /**
   * Sets the unsubscribe time that pickTime gives on the customer with that
   * id. Returns false, and changes nothing, when no customer has that id.
   */
  function updateKnownCustomer(
    customerId: string,
    pickTime: (customer: AdminCustomer) => BulkEmailUnsubscribedAt,
  ) {
    if (!storedCustomers.some((customer) => hasId(customer, customerId))) {
      return false;
    }
    storedCustomers = storedCustomers.map((customer) =>
      hasId(customer, customerId)
        ? { ...customer, bulkEmailUnsubscribedAt: pickTime(customer) }
        : customer,
    );
    return true;
  }

  return {
    current: () => storedCustomers,
    /**
     * Stamps the time once; a repeat keeps the first time, as the API does.
     * Returns false when no customer has that id.
     */
    unsubscribe: (customerId: string) =>
      updateKnownCustomer(customerId, stampUnlessUnsubscribed),
    /** Clears the time. Returns false when no customer has that id. */
    resubscribe: (customerId: string) =>
      updateKnownCustomer(customerId, () => null),
  };
}

export type RememberedCustomers = ReturnType<typeof makeRememberedCustomers>;
