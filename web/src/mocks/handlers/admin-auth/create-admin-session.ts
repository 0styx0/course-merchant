import type { operations } from "@/lib/api/generated";
import { http, HttpResponse } from "msw";
import { MOCK_API_BASE_URL } from "../../mock-api";
import { problemResponse } from "../../problem-response";

type CreateAdminSessionSuccessResponse =
  operations["createAdminSession"]["responses"][201]["content"]["application/json"];

type InvalidCredentialsResponse =
  operations["createAdminSession"]["responses"][401]["content"]["application/problem+json"];

type TooManyLoginAttemptsResponse =
  operations["createAdminSession"]["responses"][429]["content"]["application/problem+json"];

type ValidationFailedResponse =
  operations["createAdminSession"]["responses"][400]["content"]["application/problem+json"];

export const createAdminSessionUrl = `${MOCK_API_BASE_URL}/v1/admin/sessions`;

const SESSION_LENGTH_MS = 7 * 24 * 60 * 60 * 1000;

// The end time follows each request: a fixed date would pass, and the
// browser would then drop the cookie.
export const createAdminSessionSuccess = http.post(
  createAdminSessionUrl,
  () => {
    const body = {
      token: "mock-admin-session-token",
      absoluteExpiresAt: new Date(Date.now() + SESSION_LENGTH_MS).toISOString(),
    } satisfies CreateAdminSessionSuccessResponse;

    return HttpResponse.json(body, { status: 201 });
  },
);

export const createAdminSessionInvalidCredentials = http.post(
  createAdminSessionUrl,
  () => {
    const body = {
      title: "Invalid credentials",
      detail: "The email or password is wrong.",
      code: "INVALID_CREDENTIALS",
    } satisfies InvalidCredentialsResponse;

    return problemResponse(401, body);
  },
);

export const createAdminSessionTooManyAttempts = http.post(
  createAdminSessionUrl,
  () => {
    const body = {
      title: "Too many login attempts",
      detail: "Try again in 15 minutes.",
      code: "TOO_MANY_LOGIN_ATTEMPTS",
    } satisfies TooManyLoginAttemptsResponse;

    const response = problemResponse(429, body);
    response.headers.set("Retry-After", "900");
    return response;
  },
);

// The sign-in form has two fields, so it shows only the title and detail.
export const createAdminSessionValidationFailed = http.post(
  createAdminSessionUrl,
  () => {
    const body = {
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
    } satisfies ValidationFailedResponse;

    return problemResponse(400, body);
  },
);

export const createAdminSessionUnreachable = http.post(
  createAdminSessionUrl,
  () => HttpResponse.error(),
);

export const createAdminSessionNoProblemBody = http.post(
  createAdminSessionUrl,
  () => new HttpResponse(null, { status: 500 }),
);

export const createAdminSessionHandlers = {
  // `success` is the name `dev:mock` falls back to for every endpoint.
  success: createAdminSessionSuccess,
  invalidCredentials: createAdminSessionInvalidCredentials,
  tooManyAttempts: createAdminSessionTooManyAttempts,
  validationFailed: createAdminSessionValidationFailed,
  unreachable: createAdminSessionUnreachable,
  noProblemBody: createAdminSessionNoProblemBody,
};
