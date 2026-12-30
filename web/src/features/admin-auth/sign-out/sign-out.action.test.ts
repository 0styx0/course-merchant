import { http } from "msw";
import { inspect } from "node:util";
import { redirect } from "next/navigation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  deleteCurrentAdminSessionNoProblemBody,
  deleteCurrentAdminSessionSuccess,
  deleteCurrentAdminSessionUnauthorized,
  deleteCurrentAdminSessionUnreachable,
  deleteCurrentAdminSessionUrl,
} from "@/mocks/handlers/admin-auth/delete-current-admin-session";
import { problemResponse } from "@/mocks/problem-response";
import { server } from "@/mocks/server";
import { stubAdminLoginCookie } from "@/test/sign-in/stub-admin-login-cookie";
import {
  REDIRECT_SENTINEL,
  stubRedirectToThrow,
} from "@/test/sign-in/stub-redirect-to-throw";
import { ADMIN_SESSION_COOKIE_NAME } from "../session-cookie/admin-session-cookie-name";
import { signOutAction } from "./sign-out.action";

// Its default export throws outside a React Server Component build
vi.mock("server-only", () => ({}));

// The cookie store comes from `stubAdminLoginCookie`.
vi.mock("next/headers");

// `stubRedirectToThrow` makes it throw, as the real `redirect` does to stop the page.
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const ADMIN_TOKEN = "secret-admin-token";

const apiRequestsSeen = vi.fn();
let consoleError: ReturnType<typeof vi.spyOn>;
let cookieStore: ReturnType<typeof stubAdminLoginCookie>;

beforeEach(() => {
  stubRedirectToThrow();
  cookieStore = stubAdminLoginCookie(ADMIN_TOKEN);
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  apiRequestsSeen.mockClear();
  server.events.on("request:start", apiRequestsSeen);
});

afterEach(() => {
  server.events.removeListener("request:start", apiRequestsSeen);
  consoleError.mockRestore();
});

async function expectSignOutToRedirectToLogin() {
  await expect(signOutAction()).rejects.toThrow(REDIRECT_SENTINEL);
  expect(redirect).toHaveBeenCalledExactlyOnceWith("/admin/login");
}

function expectCookieDeletedOnce() {
  expect(cookieStore.delete).toHaveBeenCalledExactlyOnceWith({
    name: ADMIN_SESSION_COOKIE_NAME,
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
  });
}

function expectNoLoggedErrorHoldsToken() {
  // `inspect` prints an Error's message and stack, which `JSON.stringify` drops.
  expect(inspect(consoleError.mock.calls, { depth: null })).not.toContain(
    ADMIN_TOKEN,
  );
}

describe("signOutAction with a login cookie", () => {
  it("sends the cookie's token to the API, deletes the cookie, then redirects to login", async () => {
    const authorizations: (string | null)[] = [];
    server.use(
      http.delete(deleteCurrentAdminSessionUrl, ({ request }) => {
        authorizations.push(request.headers.get("Authorization"));
        return new Response(null, { status: 204 });
      }),
    );
    cookieStore.delete.mockImplementation(() => {
      expect(authorizations).toHaveLength(1);
    });

    await expectSignOutToRedirectToLogin();

    expect(authorizations).toEqual([`Bearer ${ADMIN_TOKEN}`]);
    expectCookieDeletedOnce();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("deletes the cookie before it redirects", async () => {
    server.use(deleteCurrentAdminSessionSuccess);

    await expectSignOutToRedirectToLogin();

    expect(cookieStore.delete.mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(redirect).mock.invocationCallOrder[0],
    );
  });

  it("deletes the cookie and logs nothing when the API answers UNAUTHORIZED", async () => {
    server.use(deleteCurrentAdminSessionUnauthorized);

    await expectSignOutToRedirectToLogin();

    expectCookieDeletedOnce();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it.each([
    {
      answer: "a 500 with a problem body",
      handler: http.delete(deleteCurrentAdminSessionUrl, () =>
        problemResponse(500, {
          title: "Server error",
          detail: "Something broke.",
          code: "INTERNAL_ERROR",
        }),
      ),
    },
    {
      answer: "an error with no problem body",
      handler: deleteCurrentAdminSessionNoProblemBody,
    },
    {
      answer: "a network error",
      handler: deleteCurrentAdminSessionUnreachable,
    },
  ])(
    "deletes the cookie, redirects and logs one error without the token on $answer",
    async ({ handler }) => {
      server.use(handler);

      await expectSignOutToRedirectToLogin();

      expectCookieDeletedOnce();
      expect(consoleError).toHaveBeenCalledTimes(1);
      expectNoLoggedErrorHoldsToken();
    },
  );
});

describe("signOutAction without a usable login cookie", () => {
  it.each([
    { cookie: "no login cookie", token: undefined },
    { cookie: "an empty login cookie", token: "" },
  ])(
    "sends a caller with $cookie to login with no API request and no delete",
    async ({ token }) => {
      cookieStore = stubAdminLoginCookie(token);

      await expectSignOutToRedirectToLogin();

      expect(apiRequestsSeen).not.toHaveBeenCalled();
      expect(cookieStore.delete).not.toHaveBeenCalled();
      expect(consoleError).not.toHaveBeenCalled();
    },
  );
});
