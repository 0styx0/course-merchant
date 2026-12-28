// @vitest-environment node
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { draftedAdminCourse } from "@/mocks/fixtures/admin-courses";
import { mockCourseImageBytes } from "@/mocks/fixtures/mock-course-image";
import {
  courseImageAsAdminError,
  courseImageAsAdminNotFound,
  courseImageAsAdminSuccess,
  courseImageAsAdminUrl,
} from "@/mocks/handlers/admin-courses/get-course-image-as-admin";
import { unauthorizedResponse } from "@/mocks/handlers/admin-auth/unauthorized-response";
import { problemResponse } from "@/mocks/problem-response";
import { server } from "@/mocks/server";
import { stubAdminLoginCookie } from "@/test/sign-in/stub-admin-login-cookie";

import { GET } from "./route";

// Its default export throws outside a React Server Component build
vi.mock("server-only", () => ({}));

// The cookie store comes from `stubAdminLoginCookie`.
vi.mock("next/headers");

const courseId = draftedAdminCourse.id;

function requestImageOf(id: string): Promise<Response> {
  return GET(new Request(`http://localhost/admin/courses/${id}/image`), {
    params: Promise.resolve({ courseId: id }),
  });
}

describe("GET /admin/courses/[courseId]/image", () => {
  beforeEach(() => {
    stubAdminLoginCookie("tok");
  });

  it("serves the stored image as private, revalidated WebP", async () => {
    server.use(courseImageAsAdminSuccess);

    const response = await requestImageOf(courseId);

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/webp");
    expect(response.headers.get("Cache-Control")).toBe("private, no-cache");
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect(bytes).toEqual(mockCourseImageBytes);
    // "RIFF" at the start, "WEBP" at byte 8
    expect([...bytes.slice(0, 4)]).toEqual([0x52, 0x49, 0x46, 0x46]);
    expect([...bytes.slice(8, 12)]).toEqual([0x57, 0x45, 0x42, 0x50]);
  });

  it("answers 404 for an id that isn't a UUID, without calling the API", async () => {
    const calls = { count: 0 };
    server.use(
      http.get(courseImageAsAdminUrl, () => {
        calls.count += 1;
        return new HttpResponse(null, { status: 500 });
      }),
    );

    const response = await requestImageOf("not-a-uuid");

    expect(response.status).toBe(404);
    expect(calls.count).toBe(0);
  });

  it("answers an empty 404 when the course doesn't exist", async () => {
    server.use(
      http.get(courseImageAsAdminUrl, () =>
        problemResponse(404, {
          title: "Course not found",
          detail: "No course exists with this ID.",
          code: "COURSE_NOT_FOUND",
        }),
      ),
    );

    const response = await requestImageOf(courseId);

    expect(response.status).toBe(404);
    expect(await response.text()).toBe("");
  });

  it("answers an empty 404 when the course has no image yet", async () => {
    server.use(courseImageAsAdminNotFound);

    const response = await requestImageOf(courseId);

    expect(response.status).toBe(404);
    expect(await response.text()).toBe("");
  });

  it("answers an empty 502 for any other API problem", async () => {
    server.use(courseImageAsAdminError);

    const response = await requestImageOf(courseId);

    expect(response.status).toBe(502);
    expect(await response.text()).toBe("");
  });

  it("throws when the API is unreachable, so Next answers 500", async () => {
    server.use(http.get(courseImageAsAdminUrl, () => HttpResponse.error()));

    await expect(requestImageOf(courseId)).rejects.toMatchObject({
      name: "TypeError",
      message: "Failed to fetch",
    });
  });

  describe("sign-in check", () => {
    function captureImageRequestHeaders() {
      const requestHeaders: Headers[] = [];
      server.use(
        http.get(courseImageAsAdminUrl, ({ request }) => {
          requestHeaders.push(request.headers);
          return new HttpResponse(mockCourseImageBytes);
        }),
      );
      return requestHeaders;
    }

    it.each([courseId, "not-a-uuid"])(
      "answers an empty 401 with no API request when signed out, for id %s",
      async (id) => {
        stubAdminLoginCookie();
        const requestHeaders = captureImageRequestHeaders();

        const response = await requestImageOf(id);

        expect(response.status).toBe(401);
        expect(await response.text()).toBe("");
        expect(requestHeaders).toHaveLength(0);
      },
    );

    it("sends the token from the login cookie to the API", async () => {
      const requestHeaders = captureImageRequestHeaders();

      await requestImageOf(courseId);

      expect(requestHeaders).toHaveLength(1);
      expect(requestHeaders[0].get("Authorization")).toBe("Bearer tok");
    });

    it("answers an empty 401, not a redirect or 502, when the API answers UNAUTHORIZED", async () => {
      server.use(http.get(courseImageAsAdminUrl, () => unauthorizedResponse()));

      const response = await requestImageOf(courseId);

      expect(response.status).toBe(401);
      expect(await response.text()).toBe("");
    });
  });
});
