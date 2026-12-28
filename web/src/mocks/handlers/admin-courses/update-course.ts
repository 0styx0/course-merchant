import type { UpdateCourseRequest } from "@/lib/types";
import type { operations } from "@/lib/api/generated";
import { http, HttpResponse } from "msw";
import { draftedAdminCourse } from "../../fixtures/admin-courses";
import { MOCK_API_BASE_URL } from "../../mock-api";
import { problemResponse } from "../../problem-response";
import { unauthorizedResponse } from "../admin-auth/unauthorized-response";
import type { RememberedCourse } from "./remembered-course";

type ValidationFailedResponse =
  operations["updateCourse"]["responses"][400]["content"]["application/problem+json"];

type InternalServerErrorResponse =
  operations["updateCourse"]["responses"][500]["content"]["application/problem+json"];

export const updateCourseUrl = `${MOCK_API_BASE_URL}/v1/admin/courses/:courseId`;

export const updateCourseSuccess = http.put(updateCourseUrl, () => {
  return HttpResponse.json(draftedAdminCourse);
});

export const updateCourseValidationFailed = http.put(updateCourseUrl, () => {
  const body = {
    title: "Validation failed",
    detail: "The request contains 1 invalid field.",
    code: "VALIDATION_FAILED",
    errors: [
      {
        field: "/schedule/endTime",
        code: "INVALID_RANGE",
        detail: "End time must be after start time.",
      },
    ],
  } satisfies ValidationFailedResponse;

  return problemResponse(400, body);
});

const updateCourseDeleteRefused = http.put(updateCourseUrl, () => {
  const body = {
    title: "Validation failed",
    detail: "The request contains 1 invalid field.",
    code: "VALIDATION_FAILED",
    errors: [
      {
        field: "/status",
        code: "HAS_ENROLLMENTS",
        detail: "Students are enrolled in this course. Archive it instead.",
      },
    ],
  } satisfies ValidationFailedResponse;

  return problemResponse(400, body);
});

export const updateCourseError = http.put(updateCourseUrl, () => {
  const body = {
    title: "Internal server error",
    detail: "We couldn't save this course right now. Please try again later.",
    code: "INTERNAL_SERVER_ERROR",
  } satisfies InternalServerErrorResponse;

  return problemResponse(500, body);
});

type FieldRefusal = { field: string; detail: string };

function refusedFieldResponse({ field, detail }: FieldRefusal) {
  const body = {
    title: "Validation failed",
    detail: "The request contains 1 invalid field.",
    code: "VALIDATION_FAILED",
    errors: [{ field, code: "INVALID_FORMAT", detail }],
  } satisfies ValidationFailedResponse;

  return problemResponse(400, body);
}

/**
 * Makes a handler that refuses the first save on `/name`, the second on
 * `/contentUrl`, and accepts the rest. Each call starts a fresh count.
 */
export function makeTwoRoundsRefusalHandler() {
  let saveCount = 0;
  return http.put(updateCourseUrl, () => {
    saveCount += 1;
    if (saveCount === 1) {
      return refusedFieldResponse({
        field: "/name",
        detail: "Name is already used by another course.",
      });
    }
    if (saveCount === 2) {
      return refusedFieldResponse({
        field: "/contentUrl",
        detail: "Content link must start with https://.",
      });
    }
    return HttpResponse.json(draftedAdminCourse);
  });
}

/** Makes a handler that stores the update and answers with the stored course. */
export function makeRememberedUpdateHandler(remembered: RememberedCourse) {
  return http.put(updateCourseUrl, async ({ request }) => {
    // MSW types the body as `any`; the app sends this request shape.
    remembered.saveSentCourse((await request.json()) as UpdateCourseRequest);
    return HttpResponse.json(remembered.current());
  });
}

export const updateCourseHandlers = {
  success: updateCourseSuccess,
  validationFailed: updateCourseValidationFailed,
  deleteRefused: updateCourseDeleteRefused,
  error: updateCourseError,
  unauthorized: http.put(updateCourseUrl, () => unauthorizedResponse()),
};
