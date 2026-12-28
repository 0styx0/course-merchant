import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { stubAdminLoginCookie } from "@/test/sign-in/stub-admin-login-cookie";
import { requireAdminSession } from "./require-admin-session";

vi.mock("next/headers");
vi.mock("next/navigation", () => ({
  redirect: vi.fn((address: string) => {
    throw new Error(`redirected to ${address}`);
  }),
}));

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

  it("redirects to login when the cookie value is empty", async () => {
    stubAdminLoginCookie("");

    await expect(requireAdminSession("/admin/students")).rejects.toThrow(
      "redirected to /admin/login?next=%2Fadmin%2Fstudents",
    );
  });

  it("returns the admin with no page address when the caller gives none", async () => {
    stubAdminLoginCookie("tok");

    await expect(requireAdminSession()).resolves.toEqual({ token: "tok" });
  });

  it("redirects to the plain login page when the caller gives no address", async () => {
    stubAdminLoginCookie();

    await expect(requireAdminSession()).rejects.toThrow(
      /^redirected to \/admin\/login$/,
    );
  });
});
