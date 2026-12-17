import type { Metadata } from "next";
import { connection } from "next/server";

import { ProblemAlert } from "@/components/problem-alert";
import { StudentIdentity } from "@/features/admin-courses/course-view/students/student-fields";
import { listCustomersAsAdmin } from "@/features/admin-students/api/admin-students.api";
import {
  selectStudents,
  selectUnfinishedCheckouts,
} from "@/features/admin-students/lists/customer-groups";
import { UnfinishedCheckoutList } from "@/features/admin-students/lists/unfinished-checkout-list";
import { goodStandingEmails } from "@/features/admin-students/standing/good-standing-emails";
import { isInGoodStanding } from "@/features/admin-students/standing/student-standing";
import { CopyAddresses } from "@/features/copy-addresses/copy-addresses";
import { AdminPageFrame } from "@/features/site-layout/page-frame/admin-page-frame";
import type { AdminCustomer } from "@/lib/types";

export const metadata: Metadata = {
  title: "Students",
  robots: { index: false },
};

const studentsHeadingId = "students-heading";

function addressCountWords(addressCount: number) {
  return addressCount === 1 ? "1 address" : `${addressCount} addresses`;
}

function StudentsCopy({ students }: { students: AdminCustomer[] }) {
  const emails = goodStandingEmails(students);
  const countWords = addressCountWords(emails.length);
  return (
    <div className="mt-4">
      <CopyAddresses
        emails={emails}
        buttonLabel={`Copy ${countWords}`}
        copiedNote={`Copied ${countWords}.`}
        noneToCopyNote="No students in good standing to copy."
      />
    </div>
  );
}

function StudentRows({ students }: { students: AdminCustomer[] }) {
  if (students.length === 0) {
    return <p className="mt-6 text-muted-foreground">No students yet.</p>;
  }
  return (
    <ul aria-labelledby={studentsHeadingId} className="mt-6 space-y-4">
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

function StudentsOverview({
  students,
  unfinishedCheckouts,
}: {
  students: AdminCustomer[];
  unfinishedCheckouts: AdminCustomer[];
}) {
  return (
    <>
      <h1 id={studentsHeadingId} className="font-heading text-h2 md:text-h1">
        Students ({students.length})
      </h1>
      {students.length > 0 && <StudentsCopy students={students} />}
      <StudentRows students={students} />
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
          students={selectStudents(result.data.customers)}
          unfinishedCheckouts={selectUnfinishedCheckouts(result.data.customers)}
        />
      )}
    </AdminPageFrame>
  );
}
