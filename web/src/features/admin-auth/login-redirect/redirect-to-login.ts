import { redirect } from "next/navigation";

const LOGIN_PATH = "/admin/login";

/**
 * Sends the admin to the login page, carrying the page they asked for in
 * `next`. An action has no page to return to, so it passes no address.
 */
export function redirectToLogin(pageAddress?: string): never {
  if (pageAddress === undefined) {
    redirect(LOGIN_PATH);
  }
  const query = new URLSearchParams({ next: pageAddress });
  redirect(`${LOGIN_PATH}?${query}`);
}
