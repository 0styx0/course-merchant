import { cookies } from "next/headers";
import { vi } from "vitest";

import { ADMIN_SESSION_COOKIE_NAME } from "@/features/admin-auth/session-cookie/admin-session-cookie-name";

type CookieStore = Awaited<ReturnType<typeof cookies>>;

/**
 * Makes `cookies()` hold the admin login cookie with `token`, or no cookie
 * when `token` is undefined. The calling test file mocks `next/headers`.
 * Returns the store, so a test can check that nothing set or deleted a cookie.
 */
export function stubAdminLoginCookie(token?: string) {
  const cookieStore = {
    get: (name: string) =>
      name === ADMIN_SESSION_COOKIE_NAME && token !== undefined
        ? { name, value: token }
        : undefined,
    set: vi.fn(),
    delete: vi.fn(),
  };
  // The cast exists because the real cookie store type is much larger than the
  // methods the code under test calls.
  vi.mocked(cookies).mockResolvedValue(cookieStore as unknown as CookieStore);
  return cookieStore;
}
