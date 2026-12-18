import { StudentRows } from "@/features/admin-students/lists/student-rows";
import type { AdminCustomer } from "@/lib/types";

export const studentsHeadingId = "students-heading";
const unsubscribedHeadingId = "unsubscribed-heading";

/**
 * The Students page's unsubscribed list under its own heading, hidden when no
 * rows are given. The heading shows `totalCount`, which a search can leave
 * above the rows listed.
 */
export function UnsubscribedSection({
  matchingUnsubscribed,
  totalCount,
}: {
  matchingUnsubscribed: AdminCustomer[];
  totalCount: number;
}) {
  if (matchingUnsubscribed.length === 0) return null;
  return (
    <section className="mt-12">
      <h2 id={unsubscribedHeadingId} className="font-heading text-h3">
        Unsubscribed ({totalCount})
      </h2>
      <StudentRows
        students={matchingUnsubscribed}
        headingId={unsubscribedHeadingId}
      />
    </section>
  );
}

function NoSubscribedNote({ allStudents }: { allStudents: AdminCustomer[] }) {
  return (
    <p className="mt-6 text-muted-foreground">
      {allStudents.length === 0
        ? "No students yet."
        : "No subscribed students."}
    </p>
  );
}

/**
 * The Students page's subscribed rows. A note says when the data holds no
 * subscribed students. Nothing shows when subscribed students exist but a
 * search matched none of them.
 */
export function SubscribedRows({
  matchingSubscribed,
  totalCount,
  allStudents,
}: {
  matchingSubscribed: AdminCustomer[];
  totalCount: number;
  allStudents: AdminCustomer[];
}) {
  if (totalCount === 0) return <NoSubscribedNote allStudents={allStudents} />;
  if (matchingSubscribed.length === 0) return null;
  return (
    <StudentRows students={matchingSubscribed} headingId={studentsHeadingId} />
  );
}
