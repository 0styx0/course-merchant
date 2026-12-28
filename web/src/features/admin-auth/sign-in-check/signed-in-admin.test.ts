import { beforeEach, describe, expect, it, vi } from "vitest";

import { stubAdminLoginCookie } from "@/test/sign-in/stub-admin-login-cookie";
import { makeAuthorizationHeaders, readSignedInAdmin } from "./signed-in-admin";

vi.mock("next/headers");

describe("signed-in admin", () => {
  beforeEach(() => stubAdminLoginCookie());

  it("holds the token from the login cookie and the page's address", async () => {
    stubAdminLoginCookie("tok");

    await expect(readSignedInAdmin("/admin/students")).resolves.toEqual({
      token: "tok",
      pageAddress: "/admin/students",
    });
  });

  it("holds only the token when the caller gives no page address", async () => {
    stubAdminLoginCookie("tok");

    await expect(readSignedInAdmin()).resolves.toEqual({ token: "tok" });
  });

  it("returns undefined when there is no login cookie", async () => {
    await expect(readSignedInAdmin("/admin/students")).resolves.toBeUndefined();
  });

  it("returns undefined when the login cookie is empty", async () => {
    stubAdminLoginCookie("");

    await expect(readSignedInAdmin("/admin/students")).resolves.toBeUndefined();
  });

  it("makes a Bearer authorization header from the token", () => {
    expect(makeAuthorizationHeaders({ token: "tok" })).toEqual({
      Authorization: "Bearer tok",
    });
  });
});
