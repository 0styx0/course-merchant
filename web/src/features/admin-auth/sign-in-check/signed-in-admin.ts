import { readAdminSessionToken } from "../session-cookie/admin-session-cookie";

/** The admin's login token and the address of the page that asked for it. */
export type SignedInAdmin = { token: string; pageAddress?: string };

/** The signed-in admin, or undefined when the login cookie is missing or empty. */
export async function readSignedInAdmin(
  pageAddress?: string,
): Promise<SignedInAdmin | undefined> {
  const token = await readAdminSessionToken();
  return token === undefined ? undefined : { token, pageAddress };
}

export function makeAuthorizationHeaders(signedInAdmin: SignedInAdmin) {
  return { Authorization: `Bearer ${signedInAdmin.token}` };
}
