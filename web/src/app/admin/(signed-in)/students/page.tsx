import type { Metadata } from "next";
import { connection } from "next/server";

import { ProblemAlert } from "@/components/problem-alert";
import { listCustomersAsAdmin } from "@/features/admin-students/api/admin-students.api";
import {
  selectStudents,
  selectSubscribedStudents,
  selectUnfinishedCheckouts,
  selectUnsubscribedStudents,
} from "@/features/admin-students/lists/customer-groups";
import { StudentRows } from "@/features/admin-students/lists/student-rows";
import { UnfinishedCheckoutList } from "@/features/admin-students/lists/unfinished-checkout-list";
import { goodStandingEmails } from "@/features/admin-students/standing/good-standing-emails";
import { CopyAddresses } from "@/features/copy-addresses/copy-addresses";
import { AdminPageFrame } from "@/features/site-layout/page-frame/admin-page-frame";
import type { AdminCustomer } from "@/lib/types";

export const metadata: Metadata = {
  title: "Students",
  robots: { index: false },
};

const studentsHeadingId = "students-heading";
const unsubscribedHeadingId = "unsubscribed-heading";

function addressCountWords(addressCount: number) {
  return addressCount === 1 ? "1 address" : `${addressCount} addresses`;
}

function StudentsCopy({ subscribed }: { subscribed: AdminCustomer[] }) {
  const emails = goodStandingEmails(subscribed);
  const countWords = addressCountWords(emails.length);
  return (
    <div className="mt-4">
      {/* A new key when the emails change, so a changed list clears the old Copied note. */}
      <CopyAddresses
        key={emails.join(",")}
        emails={emails}
        buttonLabel={`Copy ${countWords}`}
        copiedNote={`Copied ${countWords}.`}
        noneToCopyNote="No students in good standing to copy."
      />
    </div>
  );
}

function UnsubscribedSection({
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

function SubscribedRows({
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

function StudentsOverview({
  allStudents,
  unfinishedCheckouts,
}: {
  allStudents: AdminCustomer[];
  unfinishedCheckouts: AdminCustomer[];
}) {
  const subscribed = selectSubscribedStudents(allStudents);
  return (
    <>
      <h1 id={studentsHeadingId} className="font-heading text-h2 md:text-h1">
        Students ({subscribed.length})
      </h1>
      {subscribed.length > 0 && <StudentsCopy subscribed={subscribed} />}
      <SubscribedRows subscribed={subscribed} allStudents={allStudents} />
      <UnsubscribedSection
        unsubscribed={selectUnsubscribedStudents(allStudents)}
      />
      <UnfinishedCheckoutList customers={unfinishedCheckouts} />
    </>
  );
}

export default async function AdminStudentsPage() {
  await connection();
  const result = await listCustomersAsAdmin();

  return (
    <AdminPageFrame>
      {result.state === "failure" ? (
        <ProblemAlert problem={result.error} />
      ) : (
        <StudentsOverview
          allStudents={selectStudents(result.data.customers)}
          unfinishedCheckouts={selectUnfinishedCheckouts(result.data.customers)}
        />
      )}
    </AdminPageFrame>
  );
}
