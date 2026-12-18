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
import {
  studentsHeadingId,
  SubscribedRows,
  UnsubscribedSection,
} from "@/features/admin-students/lists/student-sections";
import { UnfinishedCheckoutList } from "@/features/admin-students/lists/unfinished-checkout-list";
import { goodStandingEmails } from "@/features/admin-students/standing/good-standing-emails";
import { CopyAddresses } from "@/features/copy-addresses/copy-addresses";
import { AdminPageFrame } from "@/features/site-layout/page-frame/admin-page-frame";
import type { AdminCustomer } from "@/lib/types";

export const metadata: Metadata = {
  title: "Students",
  robots: { index: false },
};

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
