import { beforeEach, describe, expect, it, vi } from "vitest";

import { stubAdminLoginCookie } from "@/test/stub-admin-login-cookie";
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

  it("holds no page address when none is given", async () => {
    stubAdminLoginCookie("tok");

    await expect(readSignedInAdmin()).resolves.toEqual({
      token: "tok",
      pageAddress: undefined,
    });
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
