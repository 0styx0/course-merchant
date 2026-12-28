import { render, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  adminCourseWithEnrollment,
  adminCourseWithImage,
} from "@/mocks/fixtures/admin-courses";
import {
  getCourseAsAdminHandlers,
  makeHeaderRecordingCourseHandler,
} from "@/mocks/handlers/admin-courses/get-course-as-admin";
import { MOCK_API_BASE_URL } from "@/mocks/mock-api";
import { unauthorizedResponse } from "@/mocks/handlers/admin-auth/unauthorized-response";
import { server } from "@/mocks/server";
import { stubAdminLoginCookie } from "@/test/sign-in/stub-admin-login-cookie";
import {
  REDIRECT_SENTINEL,
  stubRedirectToThrow,
} from "@/test/sign-in/stub-redirect-to-throw";
import AdminCoursePage, { metadata } from "./page";

// Its default export throws outside a React Server Component build
vi.mock("server-only", () => ({}));

// The cookie store comes from `stubAdminLoginCookie`.
vi.mock("next/headers");

// `stubRedirectToThrow` makes it throw, as the real `redirect` does to stop the page.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  redirect: vi.fn(),
}));

const NOT_FOUND_DIGEST = "NEXT_HTTP_ERROR_FALLBACK;404";
const courseId = adminCourseWithEnrollment.id;
const LOGIN_ADDRESS = `/admin/login?next=%2Fadmin%2Fcourses%2F${courseId}`;
const TOKEN = "secret-admin-token";

async function renderPage() {
  const page = await AdminCoursePage({
    params: Promise.resolve({ courseId }),
  });
  return render(page);
}

describe("AdminCoursePage", () => {
  beforeEach(() => {
    stubRedirectToThrow();
    stubAdminLoginCookie(TOKEN);
  });

  it("names the tab Course details and asks search engines not to index the page", () => {
    expect(metadata).toEqual({
      title: "Course details",
      robots: { index: false },
    });
  });

  it("shows the course and lists its students by name and email", async () => {
    server.use(getCourseAsAdminHandlers.withEnrollment);

    await renderPage();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "React Fundamentals",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Learn React")).toBeInTheDocument();
    expect(screen.getByText("Three small apps")).toBeInTheDocument();
    // jsdom draws the cards and the table both; the table is one to look in.
    const studentTable = within(screen.getByRole("table"));
    expect(studentTable.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(studentTable.getByText("ada@example.com")).toBeInTheDocument();
  });

  it("dates each student in the course's time zone", async () => {
    const tokyoCourse = {
      ...adminCourseWithEnrollment,
      schedule: {
        ...adminCourseWithEnrollment.schedule,
        timeZone: "Asia/Tokyo",
      },
      enrollments: [
        {
          ...adminCourseWithEnrollment.enrollments[0],
          enrolledAt: "2026-10-16T16:00:00Z",
        },
      ],
    };
    server.use(
      http.get(`${MOCK_API_BASE_URL}/v1/admin/courses/:courseId`, () =>
        HttpResponse.json(tokyoCourse),
      ),
    );

    await renderPage();

    expect(
      within(screen.getByRole("table")).getByText("Oct 17, 2026"),
    ).toBeInTheDocument();
  });

  it("says no students yet when nobody has enrolled", async () => {
    server.use(getCourseAsAdminHandlers.success);

    await renderPage();

    expect(screen.getByText("No students yet.")).toBeInTheDocument();
  });

  it("loads a stored image from the admin image route without Next's resizer", async () => {
    server.use(getCourseAsAdminHandlers.withImage);

    const { container } = await renderPage();

    expect(container.querySelector("img")).toHaveAttribute(
      "src",
      `/admin/courses/${courseId}/image?v=${adminCourseWithImage.image.version}`,
    );
  });

  it("shows no image for a course without one", async () => {
    server.use(getCourseAsAdminHandlers.success);

    const { container } = await renderPage();

    expect(container.querySelector("img")).toBeNull();
  });

  it("links the side column to the edit page", async () => {
    server.use(getCourseAsAdminHandlers.success);

    await renderPage();

    expect(screen.getByRole("link", { name: "Edit course" })).toHaveAttribute(
      "href",
      `/admin/courses/${courseId}/edit`,
    );
  });

  it("shows the API's title and detail for any other problem", async () => {
    server.use(getCourseAsAdminHandlers.error);

    await renderPage();

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Internal server error");
    expect(alert).toHaveTextContent(
      "We couldn't load this course right now. Please try again later.",
    );
  });

  it.each(["notFound", "invalidId"] as const)(
    "shows not-found when the API answers %s",
    async (scenario) => {
      server.use(getCourseAsAdminHandlers[scenario]);

      await expect(renderPage()).rejects.toThrow(NOT_FOUND_DIGEST);
    },
  );

  describe("sign-in check", () => {
    it("sends a signed-out admin to the login page, with no API request", async () => {
      stubAdminLoginCookie();
      const { handler, requestHeaders } = makeHeaderRecordingCourseHandler(
        adminCourseWithEnrollment,
      );
      server.use(handler);

      await expect(renderPage()).rejects.toThrow(REDIRECT_SENTINEL);

      expect(redirect).toHaveBeenCalledExactlyOnceWith(LOGIN_ADDRESS);
      expect(requestHeaders).toHaveLength(0);
    });

    it("sends the token from the login cookie to the API", async () => {
      const { handler, requestHeaders } = makeHeaderRecordingCourseHandler(
        adminCourseWithEnrollment,
      );
      server.use(handler);

      await renderPage();

      expect(requestHeaders).toHaveLength(1);
      expect(requestHeaders[0].get("Authorization")).toBe(`Bearer ${TOKEN}`);
    });

    it("sends the admin to the login page when the API answers UNAUTHORIZED", async () => {
      server.use(
        http.get(`${MOCK_API_BASE_URL}/v1/admin/courses/:courseId`, () =>
          unauthorizedResponse(),
        ),
      );

      await expect(renderPage()).rejects.toThrow(REDIRECT_SENTINEL);

      expect(redirect).toHaveBeenCalledExactlyOnceWith(LOGIN_ADDRESS);
    });
  });
});
