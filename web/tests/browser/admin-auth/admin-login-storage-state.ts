import { ADMIN_SESSION_COOKIE_NAME } from "@/features/admin-auth/session-cookie/admin-session-cookie-name";

// Matches the 7-day login the API gives (and the mock returns), so the browser
// keeps the cookie for a whole test run.
const sevenDaysInSeconds = 7 * 24 * 60 * 60;

/** A browser storage state that holds the admin login cookie, for a spec's `storageState`. */
export function makeAdminLoginStorageState() {
  return {
    cookies: [
      {
        name: ADMIN_SESSION_COOKIE_NAME,
        value: "browser-test-admin-token",
        domain: "localhost",
        path: "/",
        httpOnly: true,
        // Chromium (the only browser the suite runs) accepts `Secure` cookies
        // on http://localhost.
        secure: true,
        sameSite: "Lax" as const,
        expires: Math.floor(Date.now() / 1000) + sevenDaysInSeconds,
      },
    ],
    origins: [],
  };
}
