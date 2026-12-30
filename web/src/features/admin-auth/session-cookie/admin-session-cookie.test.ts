import { beforeEach, describe, expect, it, vi } from "vitest";

import { FROZEN_NOW } from "@/test/frozen-now";
import { ADMIN_SESSION_COOKIE_NAME } from "./admin-session-cookie-name";
import {
  deleteAdminSessionCookie,
  makeAdminSessionCookieOptions,
  readAdminSessionToken,
  saveAdminSessionCookie,
} from "./admin-session-cookie";

const set = vi.fn();
const get = vi.fn();
const deleteCookie = vi.fn();
vi.mock("next/headers", () => ({
  cookies: async () => ({ set, get, delete: deleteCookie }),
}));

const now = new Date("2030-01-01T00:00:00.000Z");

describe("admin session cookie", () => {
  beforeEach(() => {
    set.mockClear();
    get.mockReset();
    deleteCookie.mockClear();
  });

  it("is named with the __Host- prefix", () => {
    expect(ADMIN_SESSION_COOKIE_NAME).toBe("__Host-admin_session");
  });

  it("keeps script away, needs https, stays on the site and covers every path", () => {
    expect(
      makeAdminSessionCookieOptions("2030-01-02T00:00:00.000Z", now),
    ).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
    });
  });

  it("lasts 604800 seconds for a session ending in 7 days", () => {
    expect(
      makeAdminSessionCookieOptions("2030-01-08T00:00:00.000Z", now).maxAge,
    ).toBe(604800);
  });

  it("rounds the seconds down", () => {
    expect(
      makeAdminSessionCookieOptions("2030-01-01T00:00:10.999Z", now).maxAge,
    ).toBe(10);
  });

  it("sets the cookie with the token and the options", async () => {
    await saveAdminSessionCookie({
      token: "tok",
      absoluteExpiresAt: new Date(FROZEN_NOW + 60_000).toISOString(),
    });

    expect(set).toHaveBeenCalledExactlyOnceWith(
      ADMIN_SESSION_COOKIE_NAME,
      "tok",
      {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60,
      },
    );
  });

  it("deletes the cookie with the options it was set with, so the browser accepts the delete", async () => {
    await deleteAdminSessionCookie();

    expect(deleteCookie).toHaveBeenCalledExactlyOnceWith({
      name: "__Host-admin_session",
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
    });
  });

  describe("reading the token", () => {
    it("returns the token held by the login cookie", async () => {
      get.mockReturnValue({ name: ADMIN_SESSION_COOKIE_NAME, value: "tok" });

      await expect(readAdminSessionToken()).resolves.toBe("tok");
      expect(get).toHaveBeenCalledExactlyOnceWith("__Host-admin_session");
    });

    it("returns undefined when there is no login cookie", async () => {
      get.mockReturnValue(undefined);

      await expect(readAdminSessionToken()).resolves.toBeUndefined();
    });

    it("returns undefined when the login cookie is empty", async () => {
      get.mockReturnValue({ name: ADMIN_SESSION_COOKIE_NAME, value: "" });

      await expect(readAdminSessionToken()).resolves.toBeUndefined();
    });
  });
});
