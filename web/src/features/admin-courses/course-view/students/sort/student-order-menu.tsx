"use client";

import { SortByMenu } from "@/features/sort-by-menu/sort-by-menu";

import type { StudentOrder } from "./students-in-order";

const studentOrderLabels: Record<StudentOrder, string> = {
  newest: "Newest enrolled first",
  oldest: "Oldest enrolled first",
  active: "Active first",
  attention: "Needs attention first",
};

// The menu lists the orders in this order.
const studentOrders: StudentOrder[] = [
  "newest",
  "oldest",
  "active",
  "attention",
];

type StudentOrderMenuProps = {
  order: StudentOrder;
  onOrderChange: (order: StudentOrder) => void;
};

/** The "Sort by" menu over the Students list, offering the four student orders. */
export function StudentOrderMenu({
  order,
  onOrderChange,
}: StudentOrderMenuProps) {
  return (
    <SortByMenu
      order={order}
      onOrderChange={onOrderChange}
      orderLabels={studentOrderLabels}
      menuOrder={studentOrders}
    />
  );
}
