import "server-only";

import type { AdminCustomer, ProblemDetails, Result } from "@/lib/types";
import { api } from "@/lib/api/client";
import { toResult } from "@/lib/api/to-result";

export async function listCustomersAsAdmin(): Promise<
  Result<{ customers: AdminCustomer[] }, ProblemDetails>
> {
  return toResult(await api.GET("/admin/customers"));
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
