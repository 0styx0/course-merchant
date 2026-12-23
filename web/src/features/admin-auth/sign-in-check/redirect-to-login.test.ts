import { redirect } from "next/navigation";
import { describe, expect, it, vi } from "vitest";

import { redirectToLogin } from "./redirect-to-login";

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
