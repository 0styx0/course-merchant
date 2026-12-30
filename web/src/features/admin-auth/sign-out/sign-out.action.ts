"use server";

import { deleteCurrentAdminSession } from "../api/admin-auth.api";
import { redirectToLogin } from "../login-redirect/redirect-to-login";
import { requireAdminSession } from "../login-redirect/require-admin-session";
import type { SignedInAdmin } from "../login-redirect/signed-in-admin";
import { deleteAdminSessionCookie } from "../session-cookie/admin-session-cookie";

/** A 401 means the login had already ended, so only other failures are worth a log line. */
function logFailureUnlessUnauthorized(
  result: Awaited<ReturnType<typeof deleteCurrentAdminSession>>,
) {
  if (result.state === "failure" && result.error.code !== "UNAUTHORIZED") {
    console.error(result.error);
  }
}

/**
 * A failed call leaves the token valid on the API until it expires, which the
 * admin can't act on, so the server logs it and the sign-out goes on. The
 * logged error never holds the token.
 */
async function endApiLoginLoggingFailures(signedInAdmin: SignedInAdmin) {
  try {
    logFailureUnlessUnauthorized(
      await deleteCurrentAdminSession(signedInAdmin),
    );
  } catch (error) {
    console.error(error);
  }
}

/**
 * Signs the admin out: ends the login on the API, deletes the login cookie
 * and sends the admin to the login page. The cookie goes even when the API
 * call fails, so this browser always ends up signed out.
 */
export async function signOutAction(): Promise<void> {
  const signedInAdmin = await requireAdminSession();
  await endApiLoginLoggingFailures(signedInAdmin);
  await deleteAdminSessionCookie();
  redirectToLogin();
}
