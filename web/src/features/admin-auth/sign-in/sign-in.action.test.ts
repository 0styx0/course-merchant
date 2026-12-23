import { delay, http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { server } from "@/mocks/server";
import {
  createAdminSessionUrl,
  createAdminSessionInvalidCredentials,
  createAdminSessionNoProblemBody,
  createAdminSessionSuccess,
  createAdminSessionTooManyAttempts,
  createAdminSessionUnreachable,
  createAdminSessionValidationFailed,
} from "@/mocks/handlers/admin-auth/create-admin-session";
import { ApiAnswerWithoutProblemError } from "@/lib/api/to-result";
import { problemResponse } from "@/mocks/problem-response";
import { ADMIN_SESSION_COOKIE_NAME } from "../session-cookie/admin-session-cookie-name";
import { signInAction, type SignInFormState } from "./sign-in.action";

// Its default export throws outside a React Server Component build
vi.mock("server-only", () => ({}));

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const set = vi.fn();
vi.mock("next/headers", () => ({ cookies: async () => ({ set }) }));

// A short timeout lets the test see the abort without waiting 10 s.
vi.mock("@/lib/api/config/api-config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/config/api-config")>()),
  API_TIMEOUT_MS: 50,
}));

const { redirect } = await import("next/navigation");

const emptyState: SignInFormState = { state: "empty" };
const PASSWORD = "correct horse battery";

function makeFormData(fields: Record<string, string | File>) {
  const formData = new FormData();
  Object.entries(fields).forEach(([name, value]) => formData.set(name, value));
  return formData;
}

const typedForm = () =>
  makeFormData({ email: "ada@example.com", password: PASSWORD });

beforeEach(() => {
  vi.mocked(redirect).mockClear();
  set.mockClear();
});

describe("signInAction on a 201", () => {
  it("sets the cookie with the token, then redirects to New course", async () => {
    server.use(createAdminSessionSuccess);

    await signInAction(emptyState, typedForm());

    expect(set).toHaveBeenCalledExactlyOnceWith(
      ADMIN_SESSION_COOKIE_NAME,
      "mock-admin-session-token",
      {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge: 604800,
      },
    );
    expect(redirect).toHaveBeenCalledExactlyOnceWith("/admin/courses/new");
    expect(set.mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(redirect).mock.invocationCallOrder[0],
    );
  });

  it("ends in the redirect, so it returns no state that could hold the token", async () => {
    server.use(createAdminSessionSuccess);
    const redirectSignal = new Error("NEXT_REDIRECT");
    // The real redirect throws to leave the action.
    vi.mocked(redirect).mockImplementationOnce(() => {
      throw redirectSignal;
    });

    await expect(signInAction(emptyState, typedForm())).rejects.toBe(
      redirectSignal,
    );
  });
});

describe("signInAction on a refusal", () => {
  const serverErrorProblem = {
    title: "Internal server error",
    detail: "Something went wrong.",
    code: "INTERNAL_SERVER_ERROR",
  };

  it.each([
    [
      "401",
      createAdminSessionInvalidCredentials,
      {
        title: "Invalid credentials",
        detail: "The email or password is wrong.",
        code: "INVALID_CREDENTIALS",
      },
    ],
    [
      "429",
      createAdminSessionTooManyAttempts,
      {
        title: "Too many login attempts",
        detail: "Try again in 15 minutes.",
        code: "TOO_MANY_LOGIN_ATTEMPTS",
      },
    ],
    [
      "400",
      createAdminSessionValidationFailed,
      // The API's field errors pass through untouched; the form shows only
      // the title and detail.
      {
        title: "Validation failed",
        detail: "The request contains 1 invalid field.",
        code: "VALIDATION_FAILED",
        errors: [
          {
            field: "/email",
            code: "INVALID_FORMAT",
            detail: "Enter an email address.",
          },
        ],
      },
    ],
    [
      "500",
      http.post(createAdminSessionUrl, () =>
        problemResponse(500, serverErrorProblem),
      ),
      serverErrorProblem,
    ],
  ])(
    "returns the API's problem and the email for a %s, with no cookie",
    async (_status, handler, problem) => {
      server.use(handler);

      const state = await signInAction(emptyState, typedForm());

      expect(state).toEqual({
        state: "failure",
        problem,
        email: "ada@example.com",
      });
      expect(JSON.stringify(state)).not.toContain(PASSWORD);
      expect(set).not.toHaveBeenCalled();
      expect(redirect).not.toHaveBeenCalled();
    },
  );
});

describe("signInAction when the call throws", () => {
  const unreachableState = {
    state: "failure",
    problem: {
      title: "Can't reach the server",
      detail: "Type your password again and try in a moment.",
      code: "API_UNREACHABLE",
    },
    email: "ada@example.com",
  };

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("returns the fixed words and the email, logging the error without the password", async () => {
    server.use(createAdminSessionUnreachable);

    await expect(signInAction(emptyState, typedForm())).resolves.toEqual(
      unreachableState,
    );

    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      expect.any(TypeError),
    );
    expect(String(vi.mocked(console.error).mock.calls[0]?.[0])).not.toContain(
      PASSWORD,
    );
    expect(set).not.toHaveBeenCalled();
  });

  it("returns the same words when the API answers past the timeout", async () => {
    server.use(
      http.post(createAdminSessionUrl, async () => {
        await delay(500);
        return HttpResponse.json({});
      }),
    );

    await expect(signInAction(emptyState, typedForm())).resolves.toEqual(
      unreachableState,
    );
  });

  it("returns the server-problem words and the email, logging the error without the password", async () => {
    server.use(createAdminSessionNoProblemBody);

    await expect(signInAction(emptyState, typedForm())).resolves.toEqual({
      state: "failure",
      problem: {
        title: "The server had a problem",
        detail:
          "It answered without saying what went wrong. Type your password again and try in a moment.",
        code: "API_ANSWERED_WITHOUT_REASON",
      },
      email: "ada@example.com",
    });

    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      expect.any(ApiAnswerWithoutProblemError),
    );
    expect(String(vi.mocked(console.error).mock.calls[0]?.[0])).not.toContain(
      PASSWORD,
    );
    expect(set).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });
});

describe("signInAction with bad input", () => {
  it.each([
    [
      "a missing field",
      makeFormData({ email: "ada@example.com" }),
      { email: "ada@example.com", password: "" },
    ],
    [
      "an uploaded file",
      makeFormData({
        email: new File(["x"], "email.txt"),
        password: new File(["x"], "password.txt"),
      }),
      { email: "", password: "" },
    ],
  ])(
    "reads %s as an empty string and shows the API's 400",
    async (_name, formData, expectedBody) => {
      let sentBody: unknown;
      server.use(
        http.post(createAdminSessionUrl, async ({ request }) => {
          sentBody = await request.json();
          return problemResponse(400, {
            title: "Validation failed",
            detail: "The request contains 1 invalid field.",
            code: "VALIDATION_FAILED",
          });
        }),
      );

      const state = await signInAction(emptyState, formData);

      expect(sentBody).toEqual(expectedBody);
      expect(state).toMatchObject({
        state: "failure",
        problem: { code: "VALIDATION_FAILED" },
      });
    },
  );
});
