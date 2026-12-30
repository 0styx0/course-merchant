import "server-only";

import type { AdminCustomer, ProblemDetails, Result } from "@/lib/types";
import { api } from "@/lib/api/client";
import {
  makeAuthorizationHeaders,
  type SignedInAdmin,
} from "@/features/admin-auth/login-redirect/signed-in-admin";
import { toResultOrLogin } from "@/features/admin-auth/login-redirect/to-result-or-login";

export async function listCustomersAsAdmin(
  signedInAdmin: SignedInAdmin,
): Promise<Result<{ customers: AdminCustomer[] }, ProblemDetails>> {
  const answer = await api.GET("/admin/customers", {
    headers: makeAuthorizationHeaders(signedInAdmin),
  });
  return toResultOrLogin(answer, signedInAdmin);
}

export async function unsubscribeCustomerFromBulkEmail(
  signedInAdmin: SignedInAdmin,
  customerId: string,
): Promise<Result<undefined, ProblemDetails>> {
  const answer = await api.POST(
    "/admin/customers/{customerId}/bulk-email-unsubscription",
    {
      params: { path: { customerId } },
      headers: makeAuthorizationHeaders(signedInAdmin),
    },
  );
  return toResultOrLogin(answer, signedInAdmin);
}

export async function resubscribeCustomerToBulkEmail(
  signedInAdmin: SignedInAdmin,
  customerId: string,
): Promise<Result<undefined, ProblemDetails>> {
  const answer = await api.DELETE(
    "/admin/customers/{customerId}/bulk-email-unsubscription",
    {
      params: { path: { customerId } },
      headers: makeAuthorizationHeaders(signedInAdmin),
    },
  );
  return toResultOrLogin(answer, signedInAdmin);
}
