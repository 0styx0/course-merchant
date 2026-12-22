import type { Metadata } from "next";
import { connection } from "next/server";

import { ProblemAlert } from "@/components/problem-alert";
import { listCustomersAsAdmin } from "@/features/admin-students/api/admin-students.api";
import {
  selectStudents,
  selectUnfinishedCheckouts,
} from "@/features/admin-students/lists/customer-groups";
import { StudentsOverview } from "@/features/admin-students/lists/students-overview";
import { AdminPageFrame } from "@/features/site-layout/page-frame/admin-page-frame";

export const metadata: Metadata = {
  title: "Students",
  robots: { index: false },
};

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
