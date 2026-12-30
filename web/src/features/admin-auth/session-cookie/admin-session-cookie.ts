import { cookies } from "next/headers";
import type { AdminSession } from "@/lib/types";
import { ADMIN_SESSION_COOKIE_NAME } from "./admin-session-cookie-name";

const ADMIN_SESSION_COOKIE_FIXED_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
} as const;

/** The cookie lives as long as the session can: whole seconds from `now` to `absoluteExpiresAt`. */
export function makeAdminSessionCookieOptions(
  absoluteExpiresAt: string,
  now: Date,
) {
  const secondsLeft =
    (new Date(absoluteExpiresAt).getTime() - now.getTime()) / 1000;
  return {
    ...ADMIN_SESSION_COOKIE_FIXED_OPTIONS,
    maxAge: Math.floor(secondsLeft),
  };
}

export async function saveAdminSessionCookie(session: AdminSession) {
  (await cookies()).set(
    ADMIN_SESSION_COOKIE_NAME,
    session.token,
    makeAdminSessionCookieOptions(session.absoluteExpiresAt, new Date()),
  );
}

/**
 * Deletes the login cookie with the options the save used. A `__Host-` cookie
 * needs `Secure` and `Path=/` on the delete too, or browsers ignore it.
 */
export async function deleteAdminSessionCookie() {
  (await cookies()).delete({
    name: ADMIN_SESSION_COOKIE_NAME,
    ...ADMIN_SESSION_COOKIE_FIXED_OPTIONS,
  });
}

/** The token held by the login cookie, or undefined when the cookie is missing or empty. */
export async function readAdminSessionToken(): Promise<string | undefined> {
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE_NAME)?.value;
  return token || undefined;
}
