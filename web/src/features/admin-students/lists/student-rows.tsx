import { StudentIdentity } from "@/features/admin-courses/course-view/students/student-fields";
import { isInGoodStanding } from "@/features/admin-students/standing/student-standing";
import type { AdminCustomer } from "@/lib/types";

/**
 * One row per student, name over email, with "(Suspended)" beside anyone
 * not in good standing.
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
        <li key={student.id}>
          <StudentIdentity
            customer={student}
            nameNote={isInGoodStanding(student) ? undefined : "(Suspended)"}
          />
        </li>
      ))}
    </ul>
  );
}
