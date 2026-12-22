import type { AdminCustomer } from "@/lib/types";

/**
 * The student's most recent enrollment. The API lists enrollments newest
 * first: the contract promises it and the repository test pins it.
 */
export function newestEnrollmentOf(student: AdminCustomer) {
  return student.enrollments[0];
}
