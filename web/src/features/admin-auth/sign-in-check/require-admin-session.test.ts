import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { stubAdminLoginCookie } from "@/test/stub-admin-login-cookie";
import { redirectToLogin, requireAdminSession } from "./require-admin-session";

vi.mock("next/headers");
vi.mock("next/navigation", () => ({
  redirect: vi.fn((address: string) => {
    throw new Error(`redirected to ${address}`);
  }),
}));

describe("redirectToLogin", () => {
  it("sends the admin to the plain login page without a page address", () => {
    expect(() => redirectToLogin()).toThrow("redirected to /admin/login");
    expect(redirect).toHaveBeenLastCalledWith("/admin/login");
  });

  it("carries the page address in next, encoded", () => {
    expect(() => redirectToLogin("/admin/students")).toThrow();
    expect(redirect).toHaveBeenLastCalledWith(
      "/admin/login?next=%2Fadmin%2Fstudents",
    );
  });
});

describe("requireAdminSession", () => {
  beforeEach(() => {
    vi.mocked(redirect).mockClear();
  });

  it("returns the signed-in admin when the login cookie holds a token", async () => {
    stubAdminLoginCookie("tok");

    await expect(requireAdminSession("/admin/students")).resolves.toEqual({
      token: "tok",
      pageAddress: "/admin/students",
    });
    expect(redirect).not.toHaveBeenCalled();
  });

  it("redirects to login with the page address when there is no cookie", async () => {
    stubAdminLoginCookie();

    await expect(requireAdminSession("/admin/students")).rejects.toThrow(
      "redirected to /admin/login?next=%2Fadmin%2Fstudents",
    );
  });

  it("redirects to the plain login page when there is no cookie and no page address", async () => {
    stubAdminLoginCookie("");

    await expect(requireAdminSession()).rejects.toThrow(
      "redirected to /admin/login",
    );
  });
});
