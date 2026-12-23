import { http, HttpResponse } from "msw";
import { MOCK_API_BASE_URL } from "../../mock-api";
import { unauthorizedResponse } from "../admin-auth/unauthorized-response";
import {
  customerNotFoundResponse,
  customerUpdateErrorResponse,
} from "./customer-problem-responses";
import type { RememberedCustomers } from "./remembered-customers";

/** The URL that unsubscribe (POST) and resubscribe (DELETE) share. */
export const bulkEmailUnsubscriptionUrl = `${MOCK_API_BASE_URL}/v1/admin/customers/:customerId/bulk-email-unsubscription`;

/** Makes a handler that unsubscribes the customer in the store. */
export function makeRememberedUnsubscribeHandler(
  remembered: RememberedCustomers,
) {
  return http.post(bulkEmailUnsubscriptionUrl, ({ params }) => {
    const customerId = String(params.customerId);
    const wasKnown = remembered.unsubscribe(customerId);
    return wasKnown
      ? new HttpResponse(null, { status: 204 })
      : customerNotFoundResponse(customerId);
  });
}

export const unsubscribeCustomerFromBulkEmailHandlers = {
  success: http.post(
    bulkEmailUnsubscriptionUrl,
    () => new HttpResponse(null, { status: 204 }),
  ),
  notFound: http.post(bulkEmailUnsubscriptionUrl, ({ params }) =>
    customerNotFoundResponse(String(params.customerId)),
  ),
  error: http.post(bulkEmailUnsubscriptionUrl, customerUpdateErrorResponse),
  unauthorized: http.post(bulkEmailUnsubscriptionUrl, () =>
    unauthorizedResponse(),
  ),
};
