import { StudentIdentity } from "@/features/admin-courses/course-view/students/student-fields";
import { isInGoodStanding } from "@/features/admin-students/standing/student-standing";
import { SubscriptionButton } from "@/features/admin-students/subscription/subscription-button";
import type { AdminCustomer } from "@/lib/types";

/**
 * One row per student, name over email, with "(Suspended)" beside anyone
 * not in good standing, and a button to unsubscribe or resubscribe them. The
 * button sits under the name on a phone and beside it from md up.
 */
export function StudentRows({
  students,
  headingId,
}: {
  students: AdminCustomer[];
  headingId: string;
}) {
  return (
    <ul aria-labelledby={headingId} className="mt-6 space-y-4">
      {students.map((student) => (
        <li
          key={student.id}
          className="grid gap-3 md:grid-cols-[1fr_auto] md:items-start md:gap-x-4"
        >
          <StudentIdentity
            customer={student}
            nameNote={isInGoodStanding(student) ? undefined : "(Suspended)"}
          />
          <SubscriptionButton student={student} />
        </li>
      ))}
    </ul>
  );
}
