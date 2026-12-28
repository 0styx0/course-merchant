import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MOCK_API_BASE_URL } from "@/mocks/mock-api";
import { server } from "@/mocks/server";
import { stubAdminLoginCookie } from "@/test/sign-in/stub-admin-login-cookie";
import {
  REDIRECT_SENTINEL,
  stubRedirectToThrow,
} from "@/test/sign-in/stub-redirect-to-throw";
import NewCoursePage from "./page";

// Its default export throws outside a React Server Component build
vi.mock("server-only", () => ({}));

// The cookie store comes from `stubAdminLoginCookie`.
vi.mock("next/headers");

// Next's useRouter returns the same object on every render; the mock must too.
const router = { push: vi.fn() };
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => router,
  redirect: vi.fn(),
}));

const LOGIN_ADDRESS = "/admin/login?next=%2Fadmin%2Fcourses%2Fnew";

function countApiRequests() {
  const requestUrls: string[] = [];
  server.use(
    http.all(`${MOCK_API_BASE_URL}/*`, ({ request }) => {
      requestUrls.push(request.url);
      return new HttpResponse(null, { status: 500 });
    }),
  );
  return requestUrls;
}

describe("NewCoursePage sign-in check", () => {
  beforeEach(() => {
    stubRedirectToThrow();
  });

  it("sends a signed-out admin to the login page", async () => {
    stubAdminLoginCookie();

    await expect(NewCoursePage()).rejects.toThrow(REDIRECT_SENTINEL);

    expect(redirect).toHaveBeenCalledExactlyOnceWith(LOGIN_ADDRESS);
  });

  it("shows the New course page to a signed-in admin, with no API request", async () => {
    stubAdminLoginCookie("tok");
    const requestUrls = countApiRequests();

    render(await NewCoursePage());

    expect(
      screen.getByRole("heading", { level: 1, name: "New course" }),
    ).toBeInTheDocument();
    expect(requestUrls).toHaveLength(0);
  });
});
