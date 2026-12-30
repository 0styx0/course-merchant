import "server-only";

import { api } from "@/lib/api/client";
import { toResult } from "@/lib/api/to-result";
import {
  makeAuthorizationHeaders,
  type SignedInAdmin,
} from "@/features/admin-auth/login-redirect/signed-in-admin";
import type { AdminSession, ProblemDetails, Result } from "@/lib/types";

export type CreateAdminSessionResult = Result<AdminSession, ProblemDetails>;

/** Sends the email and password as typed; the API trims and lowercases the email. */
export async function createAdminSession(
  email: string,
  password: string,
): Promise<CreateAdminSessionResult> {
  return toResult(
    await api.POST("/admin/sessions", { body: { email, password } }),
  );
}

/**
 * Ends the login on the API, so the token fails on every server. A 401 comes
 * back as a failure, not a redirect: the caller still has to delete the cookie.
 */
export async function deleteCurrentAdminSession(
  signedInAdmin: Pick<SignedInAdmin, "token">,
): Promise<Result<undefined, ProblemDetails>> {
  return toResult(
    await api.DELETE("/admin/sessions/current", {
      headers: makeAuthorizationHeaders(signedInAdmin),
    }),
  );
}
