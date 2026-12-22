"use client";

import { useState } from "react";

import { SearchableStudentLists } from "@/features/admin-students/search/searchable-student-lists";
import { StudentListOrderMenu } from "@/features/admin-students/sort/student-list-order-menu";
import {
  studentsInListOrder,
  type StudentListOrder,
} from "@/features/admin-students/sort/students-in-list-order";
import type { AdminCustomer } from "@/lib/types";

import { selectSubscribedStudents } from "./customer-groups";
import { studentsHeadingId } from "./student-sections";

/**
 * The Students page's heading, its "Sort by" menu and the lists. The chosen
 * order lives in browser state and starts at newest enrolled. It orders every
 * student before the search splits them, and leaves unfinished checkouts
 * newest checkout first.
 */
export function StudentsOverview({
  allStudents,
  unfinishedCheckouts,
}: {
  allStudents: AdminCustomer[];
  unfinishedCheckouts: AdminCustomer[];
}) {
  const [order, setOrder] = useState<StudentListOrder>("newest");
  const subscribedStudents = selectSubscribedStudents(allStudents);
  return (
    <>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h1 id={studentsHeadingId} className="font-heading text-h2 md:text-h1">
          Students ({subscribedStudents.length})
        </h1>
        {allStudents.length > 0 && (
          <StudentListOrderMenu order={order} onOrderChange={setOrder} />
        )}
      </div>
      <SearchableStudentLists
        allStudents={studentsInListOrder(allStudents, order)}
        unfinishedCheckouts={unfinishedCheckouts}
      />
    </>
  );
}
