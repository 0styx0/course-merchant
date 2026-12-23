import { http } from "msw";
import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { adminCourseWithFuturePrice } from "@/mocks/fixtures/admin-courses";
import {
  getCourseAsAdminHandlers,
  makeHeaderRecordingCourseHandler,
} from "@/mocks/handlers/admin-courses/get-course-as-admin";
import { unauthorizedResponse } from "@/mocks/handlers/admin-auth/unauthorized-response";
import { MOCK_API_BASE_URL } from "@/mocks/mock-api";
import { server } from "@/mocks/server";
import { getAdminCourseOrNotFound } from "./get-admin-course-or-not-found";

// Its default export throws outside a React Server Component build
vi.mock("server-only", () => ({}));

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  redirect: vi.fn((address: string) => {
    throw new Error(`redirected to ${address}`);
  }),
}));

const NOT_FOUND_DIGEST = "NEXT_HTTP_ERROR_FALLBACK;404";
const courseId = adminCourseWithFuturePrice.id;
const signedInAdmin = {
  token: "tok",
  pageAddress: `/admin/courses/${courseId}`,
};
const courseUrl = `${MOCK_API_BASE_URL}/v1/admin/courses/:courseId`;

describe("getAdminCourseOrNotFound", () => {
  beforeEach(() => {
    vi.mocked(redirect).mockClear();
  });

  it("gives the course the API answers with", async () => {
    server.use(getCourseAsAdminHandlers.success);

    expect(
      await getAdminCourseOrNotFound(signedInAdmin, courseId),
    ).toMatchObject({
      state: "success",
      data: { id: courseId, name: "React Fundamentals" },
    });
  });

  it.each(["notFound", "invalidId"] as const)(
    "shows the 404 page for the %s answer",
    async (scenario) => {
      server.use(getCourseAsAdminHandlers[scenario]);

      await expect(
        getAdminCourseOrNotFound(signedInAdmin, courseId),
      ).rejects.toMatchObject({
        digest: NOT_FOUND_DIGEST,
      });
    },
  );

  it("gives any other problem back for the page to show", async () => {
    server.use(getCourseAsAdminHandlers.error);

    expect(
      await getAdminCourseOrNotFound(signedInAdmin, courseId),
    ).toMatchObject({
      state: "failure",
      error: { code: "INTERNAL_SERVER_ERROR" },
    });
  });

  it("sends the admin's token to the API", async () => {
    const { handler, requestHeaders } = makeHeaderRecordingCourseHandler(
      adminCourseWithFuturePrice,
    );
    server.use(handler);

    await getAdminCourseOrNotFound(signedInAdmin, courseId);

    expect(
      requestHeaders.map((headers) => headers.get("Authorization")),
    ).toEqual(["Bearer tok"]);
  });

  it("redirects to the login page with the page address when the API answers UNAUTHORIZED", async () => {
    server.use(http.get(courseUrl, () => unauthorizedResponse()));

    await expect(
      getAdminCourseOrNotFound(signedInAdmin, courseId),
    ).rejects.toThrow(
      `redirected to /admin/login?next=%2Fadmin%2Fcourses%2F${courseId}`,
    );
  });
});
