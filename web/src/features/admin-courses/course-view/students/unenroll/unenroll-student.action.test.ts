import { http } from "msw";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  revokeEnrollmentNotFound,
  revokeEnrollmentSuccess,
  revokeEnrollmentUrl,
} from "@/mocks/handlers/admin-courses/revoke-enrollment";
import { unauthorizedResponse } from "@/mocks/handlers/admin-auth/unauthorized-response";
import { problemResponse } from "@/mocks/problem-response";
import { server } from "@/mocks/server";
import { stubAdminLoginCookie } from "@/test/sign-in/stub-admin-login-cookie";
import {
  REDIRECT_SENTINEL,
  stubRedirectToThrow,
} from "@/test/sign-in/stub-redirect-to-throw";

import { unenrollStudentAction } from "./unenroll-student.action";

// Its default export throws outside a React Server Component build
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

// The cookie store comes from `stubAdminLoginCookie`.
vi.mock("next/headers");

// `stubRedirectToThrow` makes it throw, as the real `redirect` does to stop the action.
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const TOKEN = "secret-admin-token";
const courseId = "123e4567-e89b-12d3-a456-426614174000";
const customerId = "7c9e6679-7425-40de-944b-e07fc1f90ae7";

const invalidIdsFailure = {
  state: "failure",
  error: {
    title: "Validation failed",
    detail: "The course or student id is not valid.",
    code: "VALIDATION_FAILED",
  },
};

function captureRequests() {
  const sent = {
    urls: [] as string[],
    authorizations: [] as (string | null)[],
  };
  server.use(
    http.post(revokeEnrollmentUrl, ({ request }) => {
      sent.urls.push(new URL(request.url).pathname);
      sent.authorizations.push(request.headers.get("Authorization"));
      return new Response(null, { status: 204 });
    }),
  );
  return sent;
}

describe("unenrollStudentAction", () => {
  beforeEach(() => {
    vi.mocked(refresh).mockClear();
    stubRedirectToThrow();
    stubAdminLoginCookie(TOKEN);
    server.use(revokeEnrollmentSuccess);
  });

  it("sends the token from the login cookie to the API", async () => {
    const sent = captureRequests();

    await unenrollStudentAction(courseId, customerId);

    expect(sent.authorizations).toEqual([`Bearer ${TOKEN}`]);
  });

  // The malformed ids show the sign-in check runs before the id check.
  it.each([
    {
      signedOut: "no login cookie",
      token: undefined,
      ids: [courseId, customerId],
    },
    {
      signedOut: "an empty login cookie",
      token: "",
      ids: [courseId, customerId],
    },
    {
      signedOut: "no login cookie and malformed ids",
      token: undefined,
      ids: ["not-a-uuid", "not-a-uuid"],
    },
  ])(
    "sends a caller with $signedOut to the plain login page, with no API request",
    async ({ token, ids: [courseIdSent, customerIdSent] }) => {
      stubAdminLoginCookie(token);
      const sent = captureRequests();

      await expect(
        unenrollStudentAction(courseIdSent, customerIdSent),
      ).rejects.toThrow(REDIRECT_SENTINEL);

      expect(redirect).toHaveBeenCalledExactlyOnceWith("/admin/login");
      expect(sent.urls).toEqual([]);
    },
  );

  it("sends the admin to the plain login page when the API answers UNAUTHORIZED, and keeps the cookie", async () => {
    const cookieStore = stubAdminLoginCookie(TOKEN);
    server.use(http.post(revokeEnrollmentUrl, () => unauthorizedResponse()));

    await expect(unenrollStudentAction(courseId, customerId)).rejects.toThrow(
      REDIRECT_SENTINEL,
    );

    expect(redirect).toHaveBeenCalledExactlyOnceWith("/admin/login");
    expect(cookieStore.delete).not.toHaveBeenCalled();
    expect(cookieStore.set).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("posts to the revocation address with both ids, refreshes once and succeeds", async () => {
    const sent = captureRequests();

    await expect(unenrollStudentAction(courseId, customerId)).resolves.toEqual({
      state: "success",
      data: null,
    });

    expect(sent.urls).toEqual([
      `/v1/admin/courses/${courseId}/enrollments/${customerId}/revocation`,
    ]);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("succeeds again when the API repeats its 204", async () => {
    const sent = captureRequests();
    await unenrollStudentAction(courseId, customerId);

    await expect(unenrollStudentAction(courseId, customerId)).resolves.toEqual({
      state: "success",
      data: null,
    });
    expect(sent.urls).toHaveLength(2);
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it("returns the API's title and detail for an unknown enrollment, without a refresh", async () => {
    server.use(revokeEnrollmentNotFound);

    await expect(unenrollStudentAction(courseId, customerId)).resolves.toEqual({
      state: "failure",
      error: {
        title: "Enrollment not found",
        detail: `No enrollment exists for customer ${customerId} in course ${courseId}.`,
        code: "ENROLLMENT_NOT_FOUND",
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
      http.post(revokeEnrollmentUrl, () => problemResponse(500, serverProblem)),
    );

    await expect(unenrollStudentAction(courseId, customerId)).resolves.toEqual({
      state: "failure",
      error: serverProblem,
    });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("refuses a malformed course id without a request or a refresh", async () => {
    const sent = captureRequests();

    await expect(
      unenrollStudentAction("not-a-uuid", customerId),
    ).resolves.toEqual(invalidIdsFailure);

    expect(sent.urls).toEqual([]);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("refuses a malformed customer id without a request or a refresh", async () => {
    const sent = captureRequests();

    await expect(
      unenrollStudentAction(courseId, "not-a-uuid"),
    ).resolves.toEqual(invalidIdsFailure);

    expect(sent.urls).toEqual([]);
    expect(refresh).not.toHaveBeenCalled();
  });
});
