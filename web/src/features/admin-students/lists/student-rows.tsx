"use client";

import { useVisitorTimeZone } from "@/features/courses/course-time/use-visitor-time-zone";
import { StudentIdentity } from "@/features/admin-courses/course-view/students/student-fields";
import { EnrolledCourseList } from "@/features/admin-students/enrolled-courses/enrolled-course-list";
import { newestEnrollmentOf } from "@/features/admin-students/enrolled-courses/newest-enrollment";
import { isInGoodStanding } from "@/features/admin-students/standing/student-standing";
import { SubscriptionButton } from "@/features/admin-students/subscription/subscription-button";
import type { AdminCustomer } from "@/lib/types";
import { formatAdminDay } from "@/lib/utils/formatters";

/**
 * How many courses the student enrolled in, every enrollment counted, and the
 * day of the newest one. The count opens to the courses. The day waits for
 * the visitor's time zone.
 */
function StudentCourseSummary({
  student,
  timeZone,
}: {
  student: AdminCustomer;
  timeZone: string | undefined;
}) {
  const newestEnrollment = newestEnrollmentOf(student);
  return (
    <div className="min-w-0 text-sm text-muted-foreground">
      <EnrolledCourseList
        enrollments={student.enrollments}
        timeZone={timeZone}
      />
      {timeZone && newestEnrollment && (
        <p>
          Last enrolled {formatAdminDay(newestEnrollment.enrolledAt, timeZone)}
        </p>
      )}
    </div>
  );
}

/**
 * One row per student, name over email, with "(Suspended)" beside anyone
 * not in good standing, their course count and last enrolled day, and a
 * button to unsubscribe or resubscribe them. All three stack under the name
 * on a phone and line up in columns from md up.
 */
export function StudentRows({
  students,
  headingId,
}: {
  students: AdminCustomer[];
  headingId: string;
}) {
  const timeZone = useVisitorTimeZone();
  // The middle column's 12.5rem fits "Last enrolled Oct 30, 2026" and the
  // indented "Oct 30, 2026 · Suspended" on one line each, with room to spare.
  return (
    <ul aria-labelledby={headingId} className="mt-6 space-y-4">
      {students.map((student) => (
        <li
          key={student.id}
          className="grid gap-3 md:grid-cols-[1fr_12.5rem_auto] md:items-start md:gap-x-4"
        >
          <StudentIdentity
            customer={student}
            nameNote={isInGoodStanding(student) ? undefined : "(Suspended)"}
          />
          <StudentCourseSummary student={student} timeZone={timeZone} />
          <SubscriptionButton student={student} />
        </li>
      ))}
    </ul>
  );
}
