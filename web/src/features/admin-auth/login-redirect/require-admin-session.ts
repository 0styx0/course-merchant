import { redirectToLogin } from "./redirect-to-login";
import { readSignedInAdmin, type SignedInAdmin } from "./signed-in-admin";

/**
 * The signed-in admin, or a redirect to the login page when the login cookie
 * is missing. A page passes its address so the login page can carry it in
 * `next`; an action passes none and goes to the plain login page.
 */
export async function requireAdminSession(
  pageAddress?: string,
): Promise<SignedInAdmin> {
  const signedInAdmin = await readSignedInAdmin(pageAddress);
  return signedInAdmin ?? redirectToLogin(pageAddress);
}
