import "server-only";

import type {
  AdminCourse,
  CreateCourseRequest,
  ProblemDetails,
  Result,
  UpdateCourseRequest,
} from "@/lib/types";
import { api } from "@/lib/api/client";
import { toResult } from "@/lib/api/to-result";
import {
  makeAuthorizationHeaders,
  type SignedInAdmin,
} from "@/features/admin-auth/login-redirect/signed-in-admin";
import { toResultOrLogin } from "@/features/admin-auth/login-redirect/to-result-or-login";

export type AdminCourseResult = Result<AdminCourse, ProblemDetails>;

export async function createCourse(
  signedInAdmin: SignedInAdmin,
  request: CreateCourseRequest,
): Promise<AdminCourseResult> {
  const answer = await api.POST("/admin/courses", {
    body: request,
    headers: makeAuthorizationHeaders(signedInAdmin),
  });
  return toResultOrLogin(answer, signedInAdmin);
}

export async function getCourseAsAdmin(
  signedInAdmin: SignedInAdmin,
  courseId: string,
): Promise<AdminCourseResult> {
  const answer = await api.GET("/admin/courses/{courseId}", {
    params: { path: { courseId } },
    headers: makeAuthorizationHeaders(signedInAdmin),
  });
  return toResultOrLogin(answer, signedInAdmin);
}

// Keeps `toResult`, not `toResultOrLogin`: the browser loads this as an image,
// so the route answers 401 itself and a redirect would fetch the login page as a picture.
export async function getCourseImageAsAdmin(
  signedInAdminToken: Pick<SignedInAdmin, "token">,
  courseId: string,
): Promise<Result<ArrayBuffer, ProblemDetails>> {
  return toResult(
    await api.GET("/admin/courses/{courseId}/image", {
      params: { path: { courseId } },
      headers: makeAuthorizationHeaders(signedInAdminToken),
      parseAs: "arrayBuffer",
    }),
  );
}

export async function updateCourse(
  signedInAdmin: SignedInAdmin,
  courseId: string,
  request: UpdateCourseRequest,
): Promise<AdminCourseResult> {
  const answer = await api.PUT("/admin/courses/{courseId}", {
    params: { path: { courseId } },
    body: request,
    headers: makeAuthorizationHeaders(signedInAdmin),
  });
  return toResultOrLogin(answer, signedInAdmin);
}

export async function revokeEnrollment(
  signedInAdmin: SignedInAdmin,
  courseId: string,
  customerId: string,
): Promise<Result<undefined, ProblemDetails>> {
  const answer = await api.POST(
    "/admin/courses/{courseId}/enrollments/{customerId}/revocation",
    {
      params: { path: { courseId, customerId } },
      headers: makeAuthorizationHeaders(signedInAdmin),
    },
  );
  return toResultOrLogin(answer, signedInAdmin);
}

// The generated type calls the file a string; the serializer sends the real file.
export async function uploadCourseImage(
  signedInAdmin: SignedInAdmin,
  courseId: string,
  image: File,
): Promise<Result<undefined, ProblemDetails>> {
  const answer = await api.PUT("/admin/courses/{courseId}/image", {
    params: { path: { courseId } },
    body: { image: "" },
    bodySerializer: () => {
      const formData = new FormData();
      formData.set("image", image);
      return formData;
    },
    headers: makeAuthorizationHeaders(signedInAdmin),
  });
  return toResultOrLogin(answer, signedInAdmin);
}
