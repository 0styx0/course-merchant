import { studentAccess } from "@/features/student-access/student-access";
import type { AdminCustomer } from "@/lib/types";

/**
 * True for a student with no suspended enrollment. An un-enrolled course
 * leaves the standing good; a customer with no enrollments is no student.
 */
export function isInGoodStanding({
  enrollments,
}: Pick<AdminCustomer, "enrollments">): boolean {
  return (
    enrollments.length > 0 &&
    enrollments.every(
      (enrollment) => studentAccess(enrollment).word !== "Suspended",
    )
  );
}
