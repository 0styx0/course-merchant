import { cookies } from "next/headers";
import type { AdminSession } from "@/lib/types";

// The `__Host-` prefix makes browsers accept the cookie only with `Secure`,
// `Path=/` and no `Domain`.
export const ADMIN_SESSION_COOKIE_NAME = "__Host-admin_session";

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
