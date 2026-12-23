import type { operations } from "@/lib/api/generated";
import { http, HttpResponse } from "msw";
import { adminCustomers } from "../../fixtures/admin-students";
import { MOCK_API_BASE_URL } from "../../mock-api";
import { problemResponse } from "../../problem-response";
import { unauthorizedResponse } from "../admin-auth/unauthorized-response";
import type { RememberedCustomers } from "./remembered-customers";

type InternalServerErrorResponse =
  operations["listCustomersAsAdmin"]["responses"][500]["content"]["application/problem+json"];

const adminCustomersUrl = `${MOCK_API_BASE_URL}/v1/admin/customers`;

const adminCustomersSuccess = http.get(adminCustomersUrl, () =>
  HttpResponse.json({ customers: adminCustomers }),
);

const adminCustomersEmpty = http.get(adminCustomersUrl, () =>
  HttpResponse.json({ customers: [] }),
);

const adminCustomersError = http.get(adminCustomersUrl, () => {
  const body = {
    title: "Internal server error",
    detail: "We couldn't load the students right now. Please try again later.",
    code: "INTERNAL_SERVER_ERROR",
  } satisfies InternalServerErrorResponse;

  return problemResponse(500, body);
});

const adminCustomersUnauthorized = http.get(adminCustomersUrl, () =>
  unauthorizedResponse(),
);

/** Makes a handler that lists the customers in the store. */
export function makeRememberedListHandler(remembered: RememberedCustomers) {
  return http.get(adminCustomersUrl, () =>
    HttpResponse.json({ customers: remembered.current() }),
  );
}

export const listCustomersAsAdminHandlers = {
  success: adminCustomersSuccess,
  empty: adminCustomersEmpty,
  error: adminCustomersError,
  unauthorized: adminCustomersUnauthorized,
};
