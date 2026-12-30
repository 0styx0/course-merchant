"use server";

import { requireAdminSession } from "@/features/admin-auth/login-redirect/require-admin-session";
import { actionResultAfterRefresh } from "@/lib/actions/action-result-after-refresh";
import { isUuid } from "@/lib/ids/is-uuid";
import type { ProblemDetails, Result } from "@/lib/types";

import { revokeEnrollment } from "../../../api/admin-courses.api";

export type UnenrollStudentResult = Result<null, ProblemDetails>;

const invalidIdsProblem: ProblemDetails = {
  title: "Validation failed",
  detail: "The course or student id is not valid.",
  code: "VALIDATION_FAILED",
};

/**
 * Un-enrolls the student from the course (the API calls this revoking the
 * enrollment, at its `/revocation` address), then refreshes the page so the
 * student list shows the change.
 */
export async function unenrollStudentAction(
  courseId: string,
  customerId: string,
): Promise<UnenrollStudentResult> {
  // Anyone can call a Server Action with anything, so check the sign-in
  // first, then the ids again.
  const signedInAdmin = await requireAdminSession();
  if (!isUuid(courseId) || !isUuid(customerId)) {
    return { state: "failure", error: invalidIdsProblem };
  }
  const result = await revokeEnrollment(signedInAdmin, courseId, customerId);
  return actionResultAfterRefresh(result);
}
