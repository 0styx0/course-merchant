import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toResultOrLogin } from "./to-result-or-login";

vi.mock("next/navigation", () => ({
  redirect: vi.fn((address: string) => {
    throw new Error(`redirected to ${address}`);
  }),
}));

const signedInAdmin = { token: "tok", pageAddress: "/admin/students" };

function problemAnswer(status: number, code: string) {
  return {
    error: { title: "Title", detail: "Detail", code },
    response: new Response(null, { status }),
  };
}

describe("toResultOrLogin", () => {
  beforeEach(() => {
    vi.mocked(redirect).mockClear();
  });

  it("returns a success like toResult does", () => {
    const answer = { data: { ok: true }, response: new Response(null) };

    expect(toResultOrLogin(answer, signedInAdmin)).toEqual({
      state: "success",
      data: { ok: true },
    });
  });

  it("redirects to login with the page address on an UNAUTHORIZED problem", () => {
    expect(() =>
      toResultOrLogin(problemAnswer(401, "UNAUTHORIZED"), signedInAdmin),
    ).toThrow("redirected to /admin/login?next=%2Fadmin%2Fstudents");
  });

  it("returns a 401 with another code as a failure, with no redirect", () => {
    expect(
      toResultOrLogin(problemAnswer(401, "INVALID_CREDENTIALS"), signedInAdmin),
    ).toEqual({
      state: "failure",
      error: { title: "Title", detail: "Detail", code: "INVALID_CREDENTIALS" },
    });
    expect(redirect).not.toHaveBeenCalled();
  });

  it("returns another problem as a failure, with no redirect", () => {
    expect(
      toResultOrLogin(
        problemAnswer(500, "INTERNAL_SERVER_ERROR"),
        signedInAdmin,
      ),
    ).toMatchObject({ state: "failure" });
    expect(redirect).not.toHaveBeenCalled();
  });

  it("still throws on an error status with no problem body", () => {
    const response = new Response(null, { status: 500 });
    Object.defineProperty(response, "url", {
      value: "http://api.test/v1/admin/customers",
    });
    const answer = { error: "plain text", response };

    expect(() => toResultOrLogin(answer, signedInAdmin)).toThrow(
      /without a problem body/,
    );
  });
});
