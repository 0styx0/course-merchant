import { readAdminSessionToken } from "../session-cookie/admin-session-cookie";

/**
 * The admin's login token and the address of the page that asked for it. An
 * action has no page, so it leaves the address out.
 */
export type SignedInAdmin = { token: string; pageAddress?: string };

/**
 * The signed-in admin, or undefined when the login cookie is missing or empty.
 * Pages and actions call `requireAdminSession`, which adds the login redirect.
 */
export async function readSignedInAdmin(
  pageAddress?: string,
): Promise<SignedInAdmin | undefined> {
  const token = await readAdminSessionToken();
  return token === undefined ? undefined : { token, pageAddress };
}

/** Takes only the token, so a caller with no page address (the image route) can send it. */
export function makeAuthorizationHeaders(
  signedInAdmin: Pick<SignedInAdmin, "token">,
) {
  return { Authorization: `Bearer ${signedInAdmin.token}` };
}
