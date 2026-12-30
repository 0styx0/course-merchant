import "server-only";

import { notFound } from "next/navigation";

import type { SignedInAdmin } from "@/features/admin-auth/login-redirect/signed-in-admin";
import { isCourseMissingProblem } from "@/lib/api/is-course-missing-problem";
import { getCourseAsAdmin, type AdminCourseResult } from "./admin-courses.api";

/**
 * The admin course answer for a page that shows one course. A course the API
 * doesn't know shows Next's 404 page; any other problem comes back for the
 * page to show in its own frame.
 */
export async function getAdminCourseOrNotFound(
  signedInAdmin: SignedInAdmin,
  courseId: string,
): Promise<AdminCourseResult> {
  const result = await getCourseAsAdmin(signedInAdmin, courseId);
  if (result.state === "failure" && isCourseMissingProblem(result.error)) {
    notFound();
  }
  return result;
}
