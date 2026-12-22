import { SortByMenu } from "@/features/sort-by-menu/sort-by-menu";

import type { StudentListOrder } from "./students-in-list-order";

const studentListOrderLabels: Record<StudentListOrder, string> = {
  newest: "Newest enrolled first",
  "most-courses": "Most courses first",
  name: "Name A–Z",
  "good-standing": "Good standing first",
};

// The menu lists the orders in this order.
const studentListOrders: StudentListOrder[] = [
  "newest",
  "most-courses",
  "name",
  "good-standing",
];

type StudentListOrderMenuProps = {
  order: StudentListOrder;
  onOrderChange: (order: StudentListOrder) => void;
};

/** The "Sort by" menu over the Students page's lists, offering the four list orders. */
export function StudentListOrderMenu({
  order,
  onOrderChange,
}: StudentListOrderMenuProps) {
  return (
    <SortByMenu
      order={order}
      onOrderChange={onOrderChange}
      orderLabels={studentListOrderLabels}
      menuOrder={studentListOrders}
    />
  );
}
