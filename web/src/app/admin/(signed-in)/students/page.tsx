import type { Metadata } from "next";
import { connection } from "next/server";

import { ProblemAlert } from "@/components/problem-alert";
import { listCustomersAsAdmin } from "@/features/admin-students/api/admin-students.api";
import {
  selectStudents,
  selectSubscribedStudents,
  selectUnfinishedCheckouts,
} from "@/features/admin-students/lists/customer-groups";
import { studentsHeadingId } from "@/features/admin-students/lists/student-sections";
import { SearchableStudentLists } from "@/features/admin-students/search/searchable-student-lists";
import { studentsInListOrder } from "@/features/admin-students/sort/students-in-list-order";
import { AdminPageFrame } from "@/features/site-layout/page-frame/admin-page-frame";
import type { AdminCustomer } from "@/lib/types";

export const metadata: Metadata = {
  title: "Students",
  robots: { index: false },
};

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
      <SearchableStudentLists
        allStudents={allStudents}
        unfinishedCheckouts={unfinishedCheckouts}
      />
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
          allStudents={studentsInListOrder(
            selectStudents(result.data.customers),
            "newest",
          )}
          unfinishedCheckouts={selectUnfinishedCheckouts(result.data.customers)}
        />
      )}
    </AdminPageFrame>
  );
}
