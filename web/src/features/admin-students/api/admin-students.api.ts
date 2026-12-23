import "server-only";

import type { AdminCustomer, ProblemDetails, Result } from "@/lib/types";
import { api } from "@/lib/api/client";
import { toResult } from "@/lib/api/to-result";
import {
  makeAuthorizationHeaders,
  type SignedInAdmin,
} from "@/features/admin-auth/sign-in-check/signed-in-admin";
import { toResultOrLogin } from "@/features/admin-auth/sign-in-check/to-result-or-login";

export async function listCustomersAsAdmin(
  signedInAdmin: SignedInAdmin,
): Promise<Result<{ customers: AdminCustomer[] }, ProblemDetails>> {
  const answer = await api.GET("/admin/customers", {
    headers: makeAuthorizationHeaders(signedInAdmin),
  });
  return toResultOrLogin(answer, signedInAdmin);
}

export async function unsubscribeCustomerFromBulkEmail(
  customerId: string,
): Promise<Result<undefined, ProblemDetails>> {
  return toResult(
    await api.POST("/admin/customers/{customerId}/bulk-email-unsubscription", {
      params: { path: { customerId } },
    }),
  );
}

export async function resubscribeCustomerToBulkEmail(
  customerId: string,
): Promise<Result<undefined, ProblemDetails>> {
  return toResult(
    await api.DELETE(
      "/admin/customers/{customerId}/bulk-email-unsubscription",
      {
        params: { path: { customerId } },
      },
    ),
  );
}
