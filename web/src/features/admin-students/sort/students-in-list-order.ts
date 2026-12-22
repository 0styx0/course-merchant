import type { AdminCustomer } from "@/lib/types";

import { newestEnrollmentOf } from "../enrolled-courses/newest-enrollment";
import { isInGoodStanding } from "../standing/student-standing";

/** The orders the admin can put the Students and Unsubscribed lists in. */
export type StudentListOrder =
  "newest" | "most-courses" | "name" | "good-standing";

/** Below zero lists the first student before the second. */
type CompareListStudents = (
  first: AdminCustomer,
  second: AdminCustomer,
) => number;

function newestEnrolledTime(student: AdminCustomer) {
  return Date.parse(newestEnrollmentOf(student).enrolledAt);
}

function compareNewestEnrolledFirst(
  first: AdminCustomer,
  second: AdminCustomer,
) {
  return newestEnrolledTime(second) - newestEnrolledTime(first);
}

function compareMostCoursesFirst(first: AdminCustomer, second: AdminCustomer) {
  return second.enrollments.length - first.enrollments.length;
}

/** English collation, so "ben" sorts with "Ben" and "Élodie" among the E's. */
function compareNameAToZ(first: AdminCustomer, second: AdminCustomer) {
  return first.name.localeCompare(second.name, "en");
}

function compareGoodStandingFirst(first: AdminCustomer, second: AdminCustomer) {
  return Number(isInGoodStanding(second)) - Number(isInGoodStanding(first));
}

/**
 * A comparer that orders by the primary rule, and lists students the primary
 * rule calls equal newest enrolled first.
 */
function makeNewestEnrolledTieBreakComparer(
  primaryComparer: CompareListStudents,
): CompareListStudents {
  return (first, second) =>
    primaryComparer(first, second) || compareNewestEnrolledFirst(first, second);
}

const compareListStudentsByOrder: Record<
  StudentListOrder,
  CompareListStudents
> = {
  newest: compareNewestEnrolledFirst,
  "most-courses": makeNewestEnrolledTieBreakComparer(compareMostCoursesFirst),
  name: makeNewestEnrolledTieBreakComparer(compareNameAToZ),
  "good-standing": makeNewestEnrolledTieBreakComparer(compareGoodStandingFirst),
};

/**
 * A new list of the students in the chosen order; the input stays as it was.
 * Students who tie on every rule keep the given order, because the sort is
 * stable. Every student needs at least one enrollment, because the newest
 * enrolled rule reads it; `selectStudents` gives only such customers.
 */
export function studentsInListOrder(
  students: readonly AdminCustomer[],
  order: StudentListOrder,
): AdminCustomer[] {
  return students.toSorted(compareListStudentsByOrder[order]);
}
