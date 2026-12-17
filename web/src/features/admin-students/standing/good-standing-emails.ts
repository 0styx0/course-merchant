import type { AdminCustomer } from "@/lib/types";

import { isInGoodStanding } from "./student-standing";

/**
 * The email addresses of the students in good standing, in the order given.
 * An un-enrolled student stays in, because only a suspension takes a student
 * out; the course page's copy covers one course, so it keeps only Active students.
 */
export function goodStandingEmails(customers: AdminCustomer[]) {
  return customers.filter(isInGoodStanding).map((customer) => customer.email);
}
