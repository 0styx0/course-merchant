"use server";

import { requireAdminSession } from "@/features/admin-auth/login-redirect/require-admin-session";
import { isUuid } from "@/lib/ids/is-uuid";

import { uploadCourseImage } from "../../api/admin-courses.api";
import {
  invalidCourseIdFailure,
  invalidImageFailure,
  problemFailure,
  successWithCourseId,
  type CourseActionResult,
} from "../course-action-result";

function imageFileFrom(formData: FormData): File | undefined {
  const image = formData.get("image");
  return image instanceof File && image.size > 0 ? image : undefined;
}

/** Stores the chosen file as the course's image. */
export async function uploadCourseImageAction(
  courseId: string,
  formData: FormData,
): Promise<CourseActionResult> {
  // Anyone can call a Server Action with anything and skip the browser's
  // checks, so check the sign-in first, then check the input here too.
  const signedInAdmin = await requireAdminSession();
  if (!isUuid(courseId)) return invalidCourseIdFailure();
  const image = imageFileFrom(formData);
  if (!image) return invalidImageFailure();

  const result = await uploadCourseImage(signedInAdmin, courseId, image);
  if (result.state === "failure") return problemFailure(result.error);
  return successWithCourseId(courseId);
}
