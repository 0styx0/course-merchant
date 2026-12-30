import { http } from "msw";
import { redirect } from "next/navigation";
import { beforeEach, expect, it } from "vitest";

import { unauthorizedResponse } from "@/mocks/handlers/admin-auth/unauthorized-response";
import { server } from "@/mocks/server";

import { stubAdminLoginCookie } from "./stub-admin-login-cookie";
import {
  REDIRECT_SENTINEL,
  stubRedirectToThrow,
} from "./stub-redirect-to-throw";

const ADMIN_TOKEN = "secret-admin-token";

/** The one API request a Server Action sends once the admin is signed in. */
export type ActionApiRequest = {
  method: "post" | "put";
  url: string;
  makeSuccessResponse: () => Response;
};

/** What `defineActionLoginRedirectTests` needs to call one Server Action. */
export type ActionLoginRedirectSetup = {
  apiRequest: ActionApiRequest;
  callAction: () => Promise<unknown>;
  /** Calls the action with input its own checks refuse. */
  callActionWithJunkInput: () => Promise<unknown>;
  /** Extra checks after the API's 401 sent the admin to login, e.g. no refresh. */
  expectAfterUnauthorizedRedirect?: () => void;
};

function captureAuthorizations({
  method,
  url,
  makeSuccessResponse,
}: ActionApiRequest) {
  const authorizations: (string | null)[] = [];
  server.use(
    http[method](url, ({ request }) => {
      authorizations.push(request.headers.get("Authorization"));
      return makeSuccessResponse();
    }),
  );
  return authorizations;
}

/**
 * Adds the sign-in tests every admin Server Action shares to the calling
 * `describe`: it sends the cookie's token, a caller with no usable cookie goes
 * to login before any input check or request, and the API's 401 goes to login
 * with the cookie kept. The calling file mocks `next/headers` and
 * `next/navigation`, as `stubAdminLoginCookie` and `stubRedirectToThrow` say.
 */
export function defineActionLoginRedirectTests({
  apiRequest,
  callAction,
  callActionWithJunkInput,
  expectAfterUnauthorizedRedirect,
}: ActionLoginRedirectSetup) {
  beforeEach(() => {
    stubRedirectToThrow();
    stubAdminLoginCookie(ADMIN_TOKEN);
  });

  it("sends the token from the login cookie to the API", async () => {
    const authorizations = captureAuthorizations(apiRequest);

    await expect(callAction()).resolves.toMatchObject({ state: "success" });

    expect(authorizations).toEqual([`Bearer ${ADMIN_TOKEN}`]);
  });

  // The junk input shows the sign-in check runs before the input checks.
  it.each([
    { signedOut: "no login cookie", token: undefined, sendsJunk: false },
    { signedOut: "an empty login cookie", token: "", sendsJunk: false },
    {
      signedOut: "no login cookie and junk input",
      token: undefined,
      sendsJunk: true,
    },
  ])(
    "sends a caller with $signedOut to the plain login page, with no API request",
    async ({ token, sendsJunk }) => {
      stubAdminLoginCookie(token);
      const authorizations = captureAuthorizations(apiRequest);

      await expect(
        sendsJunk ? callActionWithJunkInput() : callAction(),
      ).rejects.toThrow(REDIRECT_SENTINEL);

      expect(redirect).toHaveBeenCalledExactlyOnceWith("/admin/login");
      expect(authorizations).toEqual([]);
    },
  );

  it("sends the admin to the plain login page when the API answers UNAUTHORIZED, and keeps the cookie", async () => {
    const cookieStore = stubAdminLoginCookie(ADMIN_TOKEN);
    server.use(
      http[apiRequest.method](apiRequest.url, () => unauthorizedResponse()),
    );

    await expect(callAction()).rejects.toThrow(REDIRECT_SENTINEL);

    expect(redirect).toHaveBeenCalledExactlyOnceWith("/admin/login");
    expect(cookieStore.delete).not.toHaveBeenCalled();
    expect(cookieStore.set).not.toHaveBeenCalled();
    expectAfterUnauthorizedRedirect?.();
  });
}
