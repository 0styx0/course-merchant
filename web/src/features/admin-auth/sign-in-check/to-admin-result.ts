import { toResult, type ApiAnswer } from "@/lib/api/to-result";
import { redirectToLogin } from "./require-admin-session";
import type { SignedInAdmin } from "./signed-in-admin";

/** `toResult`, except an UNAUTHORIZED problem sends the admin to the login page. */
export function toAdminResult<T>(
  answer: ApiAnswer<T>,
  signedInAdmin: SignedInAdmin,
) {
  const result = toResult(answer);
  if (result.state === "failure" && result.error.code === "UNAUTHORIZED") {
    redirectToLogin(signedInAdmin.pageAddress);
  }
  return result;
}
