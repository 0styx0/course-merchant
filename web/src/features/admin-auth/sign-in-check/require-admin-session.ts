import { redirect } from "next/navigation";

import { readSignedInAdmin, type SignedInAdmin } from "./signed-in-admin";

const LOGIN_PATH = "/admin/login";

/** Sends the admin to the login page, carrying the page they asked for in `next`. */
export function redirectToLogin(pageAddress?: string): never {
  if (pageAddress === undefined) {
    redirect(LOGIN_PATH);
  }
  const query = new URLSearchParams({ next: pageAddress });
  redirect(`${LOGIN_PATH}?${query}`);
}

/** The signed-in admin, or a redirect to the login page when the login cookie is missing. */
export async function requireAdminSession(
  pageAddress?: string,
): Promise<SignedInAdmin> {
  const signedInAdmin = await readSignedInAdmin(pageAddress);
  return signedInAdmin ?? redirectToLogin(pageAddress);
}
