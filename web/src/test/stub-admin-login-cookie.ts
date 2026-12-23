import { cookies } from "next/headers";
import { vi } from "vitest";

import { ADMIN_SESSION_COOKIE_NAME } from "@/features/admin-auth/session-cookie/admin-session-cookie-name";

type CookieStore = Awaited<ReturnType<typeof cookies>>;

/**
 * Makes `cookies()` hold the admin login cookie with `token`, or no cookie
 * when `token` is undefined. The calling test file mocks `next/headers`.
 */
export function stubAdminLoginCookie(token?: string) {
  // The cast exists because the real cookie store type is much larger than the
  // one method the code under test reads.
  const cookieStore = {
    get: (name: string) =>
      name === ADMIN_SESSION_COOKIE_NAME && token !== undefined
        ? { name, value: token }
        : undefined,
  } as unknown as CookieStore;
  vi.mocked(cookies).mockResolvedValue(cookieStore);
}
