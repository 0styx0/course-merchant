import type { operations } from "@/lib/api/generated";
import type { AdminCourse } from "@/lib/types";
import { http, HttpResponse } from "msw";
import {
  adminCourseWithEnrollment,
  adminCourseWithEveryStudentCase,
  adminCourseWithFuturePrice,
  adminCourseWithImage,
  publishedAdminCourse,
} from "../../fixtures/admin-courses";
import { MOCK_API_BASE_URL } from "../../mock-api";
import { problemResponse } from "../../problem-response";
import type { RememberedCourse } from "./remembered-course";

type InvalidCourseIdResponse =
  operations["getCourseAsAdmin"]["responses"][400]["content"]["application/problem+json"];

type CourseNotFoundResponse =
  operations["getCourseAsAdmin"]["responses"][404]["content"]["application/problem+json"];

type InternalServerErrorResponse =
  operations["getCourseAsAdmin"]["responses"][500]["content"]["application/problem+json"];

const adminCourseByIdUrl = `${MOCK_API_BASE_URL}/v1/admin/courses/:courseId`;

function makeAdminCourseByIdHandler(course: AdminCourse) {
  return http.get(adminCourseByIdUrl, () => HttpResponse.json(course));
}

const adminCourseByIdSuccess = makeAdminCourseByIdHandler(
  adminCourseWithFuturePrice,
);
const adminCourseByIdWithImage =
  makeAdminCourseByIdHandler(adminCourseWithImage);
const adminCourseByIdWithEnrollment = makeAdminCourseByIdHandler(
  adminCourseWithEnrollment,
);

const adminCourseByIdWithEveryStudentCase = makeAdminCourseByIdHandler(
  adminCourseWithEveryStudentCase,
);

const adminCourseByIdPublished =
  makeAdminCourseByIdHandler(publishedAdminCourse);

const adminCourseByIdNotFound = http.get(adminCourseByIdUrl, ({ params }) => {
  const body = {
    title: "Course not found",
    detail: `No course exists with ID ${params.courseId}.`,
    code: "COURSE_NOT_FOUND",
  } satisfies CourseNotFoundResponse;

  return problemResponse(404, body);
});

const adminCourseByIdInvalidId = http.get(adminCourseByIdUrl, ({ params }) => {
  const body = {
    title: "Invalid course ID",
    detail: `'${params.courseId}' is not a valid course identifier.`,
    code: "INVALID_COURSE_ID",
  } satisfies InvalidCourseIdResponse;

  return problemResponse(400, body);
});

const adminCourseByIdError = http.get(adminCourseByIdUrl, () => {
  const body = {
    title: "Internal server error",
    detail: "We couldn't load this course right now. Please try again later.",
    code: "INTERNAL_SERVER_ERROR",
  } satisfies InternalServerErrorResponse;

  return problemResponse(500, body);
});

/** Makes a handler that answers with the stored course. */
export function makeRememberedGetHandler(remembered: RememberedCourse) {
  return http.get(adminCourseByIdUrl, () =>
    HttpResponse.json(remembered.current()),
  );
}

export const getCourseAsAdminHandlers = {
  success: adminCourseByIdSuccess,
  withImage: adminCourseByIdWithImage,
  withEnrollment: adminCourseByIdWithEnrollment,
  withEveryStudentCase: adminCourseByIdWithEveryStudentCase,
  published: adminCourseByIdPublished,
  notFound: adminCourseByIdNotFound,
  invalidId: adminCourseByIdInvalidId,
  error: adminCourseByIdError,
};

/**
 * A handler that answers with `course` and a list that fills with the headers
 * of each request it receives, so a test can check what the page sent.
 */
export function makeHeaderRecordingCourseHandler(course: AdminCourse) {
  const requestHeaders: Headers[] = [];
  const handler = http.get(adminCourseByIdUrl, ({ request }) => {
    requestHeaders.push(request.headers);
    return HttpResponse.json(course);
  });
  return { handler, requestHeaders };
}
