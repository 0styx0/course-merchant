import { http } from "msw";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { bulkEmailUnsubscriptionUrl } from "@/mocks/handlers/admin-students/unsubscribe-customer-from-bulk-email";
import { resubscribeCustomerToBulkEmailHandlers } from "@/mocks/handlers/admin-students/resubscribe-customer-to-bulk-email";
import { unsubscribeCustomerFromBulkEmailHandlers } from "@/mocks/handlers/admin-students/unsubscribe-customer-from-bulk-email";
import { unauthorizedResponse } from "@/mocks/handlers/admin-auth/unauthorized-response";
import { problemResponse } from "@/mocks/problem-response";
import { server } from "@/mocks/server";
import { stubAdminLoginCookie } from "@/test/sign-in/stub-admin-login-cookie";
import {
  REDIRECT_SENTINEL,
  stubRedirectToThrow,
} from "@/test/sign-in/stub-redirect-to-throw";

import {
  resubscribeToBulkEmailAction,
  unsubscribeFromBulkEmailAction,
} from "./bulk-email-subscription.action";

// Its default export throws outside a React Server Component build
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

// The cookie store comes from `stubAdminLoginCookie`.
vi.mock("next/headers");

// `stubRedirectToThrow` makes it throw, as the real `redirect` does to stop the action.
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const TOKEN = "secret-admin-token";
const customerId = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
const expectedPath = `/v1/admin/customers/${customerId}/bulk-email-unsubscription`;

const invalidIdFailure = {
  state: "failure",
  error: {
    title: "Validation failed",
    detail: "The student id is not valid.",
    code: "VALIDATION_FAILED",
  },
};

type Direction = {
  name: string;
  run: (
    customerId: string,
  ) => ReturnType<typeof unsubscribeFromBulkEmailAction>;
  method: "post" | "delete";
  handlers: typeof resubscribeCustomerToBulkEmailHandlers;
};

const directions: Direction[] = [
  {
    name: "unsubscribeFromBulkEmailAction",
    run: unsubscribeFromBulkEmailAction,
    method: "post",
    handlers: unsubscribeCustomerFromBulkEmailHandlers,
  },
  {
    name: "resubscribeToBulkEmailAction",
    run: resubscribeToBulkEmailAction,
    method: "delete",
    handlers: resubscribeCustomerToBulkEmailHandlers,
  },
];

function captureRequests(direction: Direction) {
  const sent = {
    urls: [] as string[],
    authorizations: [] as (string | null)[],
  };
  server.use(
    http[direction.method](bulkEmailUnsubscriptionUrl, ({ request }) => {
      sent.urls.push(new URL(request.url).pathname);
      sent.authorizations.push(request.headers.get("Authorization"));
      return new Response(null, { status: 204 });
    }),
  );
  return sent;
}

beforeEach(() => {
  vi.mocked(refresh).mockClear();
  stubRedirectToThrow();
  stubAdminLoginCookie(TOKEN);
});

describe.each(directions)("$name", (direction) => {
  it("sends its request to the bulk-email-unsubscription address, refreshes once and succeeds", async () => {
    const sent = captureRequests(direction);

    await expect(direction.run(customerId)).resolves.toEqual({
      state: "success",
      data: null,
    });

    expect(sent.urls).toEqual([expectedPath]);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("sends the token from the login cookie to the API", async () => {
    const sent = captureRequests(direction);

    await direction.run(customerId);

    expect(sent.authorizations).toEqual([`Bearer ${TOKEN}`]);
  });

  // The malformed id shows the sign-in check runs before the id check.
  it.each([
    { signedOut: "no login cookie", token: undefined, id: customerId },
    { signedOut: "an empty login cookie", token: "", id: customerId },
    {
      signedOut: "no login cookie and a malformed id",
      token: undefined,
      id: "not-a-uuid",
    },
  ])(
    "sends a caller with $signedOut to the plain login page, with no API request",
    async ({ token, id }) => {
      stubAdminLoginCookie(token);
      const sent = captureRequests(direction);

      await expect(direction.run(id)).rejects.toThrow(REDIRECT_SENTINEL);

      expect(redirect).toHaveBeenCalledExactlyOnceWith("/admin/login");
      expect(sent.urls).toEqual([]);
    },
  );

  it("sends the admin to the plain login page when the API answers UNAUTHORIZED, and keeps the cookie", async () => {
    const cookieStore = stubAdminLoginCookie(TOKEN);
    server.use(
      http[direction.method](bulkEmailUnsubscriptionUrl, () =>
        unauthorizedResponse(),
      ),
    );

    await expect(direction.run(customerId)).rejects.toThrow(REDIRECT_SENTINEL);

    expect(redirect).toHaveBeenCalledExactlyOnceWith("/admin/login");
    expect(cookieStore.delete).not.toHaveBeenCalled();
    expect(cookieStore.set).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("refuses a malformed id without a request or a refresh", async () => {
    const sent = captureRequests(direction);

    await expect(direction.run("not-a-uuid")).resolves.toEqual(
      invalidIdFailure,
    );

    expect(sent.urls).toEqual([]);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("returns the API's title and detail for an unknown customer, without a refresh", async () => {
    server.use(direction.handlers.notFound);

    await expect(direction.run(customerId)).resolves.toEqual({
      state: "failure",
      error: {
        title: "Customer not found",
        detail: `No customer exists with ID ${customerId}.`,
        code: "CUSTOMER_NOT_FOUND",
      },
    });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("returns the API's title and detail for a server error, without a refresh", async () => {
    // Words found nowhere in the app, so only a pass-through can return them.
    const serverProblem = {
      title: "Server error seen only in this test",
      detail: "Detail seen only in this test.",
      code: "INTERNAL_SERVER_ERROR",
    };
    server.use(
      http[direction.method](bulkEmailUnsubscriptionUrl, () =>
        problemResponse(500, serverProblem),
      ),
    );

    await expect(direction.run(customerId)).resolves.toEqual({
      state: "failure",
      error: serverProblem,
    });
    expect(refresh).not.toHaveBeenCalled();
  });
});
