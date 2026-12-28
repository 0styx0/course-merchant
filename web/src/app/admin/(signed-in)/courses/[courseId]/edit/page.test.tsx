import { render, screen } from "@testing-library/react";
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
import { stubAdminLoginCookie } from "@/test/sign-in/stub-admin-login-cookie";
import {
  REDIRECT_SENTINEL,
  stubRedirectToThrow,
} from "@/test/sign-in/stub-redirect-to-throw";
import EditCoursePage from "./page";

// Its default export throws outside a React Server Component build
vi.mock("server-only", () => ({}));

// The cookie store comes from `stubAdminLoginCookie`.
vi.mock("next/headers");

// `stubRedirectToThrow` makes it throw, as the real `redirect` does to stop the page.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  redirect: vi.fn(),
}));

const courseId = adminCourseWithFuturePrice.id;
const LOGIN_ADDRESS = `/admin/login?next=%2Fadmin%2Fcourses%2F${courseId}%2Fedit`;
const TOKEN = "secret-admin-token";
const courseUrl = `${MOCK_API_BASE_URL}/v1/admin/courses/:courseId`;

function openEditPage(saved?: string) {
  return EditCoursePage({
    params: Promise.resolve({ courseId }),
    searchParams: Promise.resolve({ saved }),
  });
}

describe("EditCoursePage sign-in check", () => {
  beforeEach(() => {
    stubRedirectToThrow();
    stubAdminLoginCookie(TOKEN);
  });

  it("sends a signed-out admin to the login page without ?saved, with no API request", async () => {
    stubAdminLoginCookie();
    const { handler, requestHeaders } = makeHeaderRecordingCourseHandler(
      adminCourseWithFuturePrice,
    );
    server.use(handler);

    await expect(openEditPage("draft")).rejects.toThrow(REDIRECT_SENTINEL);

    expect(redirect).toHaveBeenCalledExactlyOnceWith(LOGIN_ADDRESS);
    expect(requestHeaders).toHaveLength(0);
  });

  it("sends the token from the login cookie to the API", async () => {
    const { handler, requestHeaders } = makeHeaderRecordingCourseHandler(
      adminCourseWithFuturePrice,
    );
    server.use(handler);

    await openEditPage();

    expect(requestHeaders).toHaveLength(1);
    expect(requestHeaders[0].get("Authorization")).toBe(`Bearer ${TOKEN}`);
  });

  it("sends the admin to the login page when the API answers UNAUTHORIZED", async () => {
    server.use(http.get(courseUrl, () => unauthorizedResponse()));

    await expect(openEditPage()).rejects.toThrow(REDIRECT_SENTINEL);

    expect(redirect).toHaveBeenCalledExactlyOnceWith(LOGIN_ADDRESS);
  });
});

describe("EditCoursePage", () => {
  beforeEach(() => {
    stubRedirectToThrow();
    stubAdminLoginCookie(TOKEN);
  });

  it("shows the edit form for the course", async () => {
    server.use(getCourseAsAdminHandlers.success);

    render(await openEditPage());

    expect(
      screen.getByRole("heading", { level: 1, name: "Edit course" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Course name")).toHaveValue(
      "React Fundamentals",
    );
  });

  it("shows the saved-as-draft note when the address says ?saved=draft", async () => {
    server.use(getCourseAsAdminHandlers.success);

    render(await openEditPage("draft"));

    expect(screen.getByText("Saved as a draft")).toBeInTheDocument();
  });

  it("shows the API's problem in an alert in place of the form", async () => {
    server.use(getCourseAsAdminHandlers.error);

    render(await openEditPage());

    expect(screen.getByRole("alert")).toHaveTextContent(
      "We couldn't load this course right now. Please try again later.",
    );
    expect(screen.queryByLabelText("Course name")).not.toBeInTheDocument();
  });

  it("shows the 404 page when the course doesn't exist", async () => {
    server.use(getCourseAsAdminHandlers.notFound);

    await expect(openEditPage()).rejects.toMatchObject({
      digest: "NEXT_HTTP_ERROR_FALLBACK;404",
    });
  });
});
