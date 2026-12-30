"use server";

import { requireAdminSession } from "@/features/admin-auth/login-redirect/require-admin-session";

import { createCourse } from "../../api/admin-courses.api";
import {
  invalidFormFailure,
  problemFailure,
  successWithCourseId,
  type CourseActionResult,
} from "../course-action-result";
import {
  courseFormSchema,
  type CourseFormValues,
} from "../../validation/course-form-schema";
import { toCourseRequest } from "../to-course-request";

/** Saves the form as a drafted course. */
export async function createCourseAction(
  values: CourseFormValues,
): Promise<CourseActionResult> {
  // Anyone can call a Server Action with anything and skip the browser's
  // checks, so check the sign-in first, then check the input here too.
  const signedInAdmin = await requireAdminSession();
  const checked = courseFormSchema.safeParse(values);
  if (!checked.success) return invalidFormFailure(checked.error);

  const result = await createCourse(
    signedInAdmin,
    toCourseRequest(checked.data, "drafted"),
  );
  if (result.state === "failure") return problemFailure(result.error);
  return successWithCourseId(result.data.id);
}
