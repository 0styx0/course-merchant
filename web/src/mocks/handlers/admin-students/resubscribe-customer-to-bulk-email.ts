import { http, HttpResponse } from "msw";
import {
  customerNotFoundResponse,
  customerUpdateErrorResponse,
} from "./customer-problem-responses";
import type { RememberedCustomers } from "./remembered-customers";
import { bulkEmailUnsubscriptionUrl } from "./unsubscribe-customer-from-bulk-email";

/** Makes a handler that resubscribes the customer in the store. */
export function makeRememberedResubscribeHandler(
  remembered: RememberedCustomers,
) {
  return http.delete(bulkEmailUnsubscriptionUrl, ({ params }) => {
    const customerId = String(params.customerId);
    const wasKnown = remembered.resubscribe(customerId);
    return wasKnown
      ? new HttpResponse(null, { status: 204 })
      : customerNotFoundResponse(customerId);
  });
}

export const resubscribeCustomerToBulkEmailHandlers = {
  success: http.delete(
    bulkEmailUnsubscriptionUrl,
    () => new HttpResponse(null, { status: 204 }),
  ),
  notFound: http.delete(bulkEmailUnsubscriptionUrl, ({ params }) =>
    customerNotFoundResponse(String(params.customerId)),
  ),
  error: http.delete(bulkEmailUnsubscriptionUrl, customerUpdateErrorResponse),
};
