import { StudentRows } from "@/features/admin-students/lists/student-rows";
import type { AdminCustomer } from "@/lib/types";

export const studentsHeadingId = "students-heading";
const unsubscribedHeadingId = "unsubscribed-heading";

/** The Students page's unsubscribed list under its own heading, hidden when empty. */
export function UnsubscribedSection({
  unsubscribed,
}: {
  unsubscribed: AdminCustomer[];
}) {
  if (unsubscribed.length === 0) return null;
  return (
    <section className="mt-12">
      <h2 id={unsubscribedHeadingId} className="font-heading text-h3">
        Unsubscribed ({unsubscribed.length})
      </h2>
      <StudentRows students={unsubscribed} headingId={unsubscribedHeadingId} />
    </section>
  );
}

/** The Students page's subscribed rows, or a note when there are none. */
export function SubscribedRows({
  subscribed,
  allStudents,
}: {
  subscribed: AdminCustomer[];
  allStudents: AdminCustomer[];
}) {
  if (subscribed.length > 0) {
    return <StudentRows students={subscribed} headingId={studentsHeadingId} />;
  }
  return (
    <p className="mt-6 text-muted-foreground">
      {allStudents.length === 0
        ? "No students yet."
        : "No subscribed students."}
    </p>
  );
}
