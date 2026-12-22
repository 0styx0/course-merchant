"use client";

import { useVisitorTimeZone } from "@/features/courses/course-time/use-visitor-time-zone";
import type { AdminCustomer } from "@/lib/types";
import { formatAdminDay } from "@/lib/utils/formatters";

type UnfinishedCustomer = Pick<
  AdminCustomer,
  "id" | "name" | "email" | "latestCheckoutStartedAt"
>;

const unfinishedHeadingId = "unfinished-checkouts-heading";

// Shown only once the browser's zone is known, so the server's HTML and the
// first browser render match.
function CheckoutDay({
  startedAt,
  timeZone,
}: {
  startedAt: string | null;
  timeZone: string | undefined;
}) {
  if (startedAt === null || timeZone === undefined) return null;
  return (
    <>
      <span aria-hidden="true">{" · "}</span>
      <span>{formatAdminDay(startedAt, timeZone)}</span>
    </>
  );
}

function UnfinishedCheckoutRow({
  customer,
  timeZone,
}: {
  customer: UnfinishedCustomer;
  timeZone: string | undefined;
}) {
  return (
    <li className="flex flex-wrap">
      <span className="font-medium">{customer.name}</span>
      <span aria-hidden="true">{" · "}</span>
      <span className="wrap-anywhere text-muted-foreground">
        {customer.email}
      </span>
      <CheckoutDay
        startedAt={customer.latestCheckoutStartedAt}
        timeZone={timeZone}
      />
    </li>
  );
}

/**
 * Customers who started a checkout and never paid, in the order given (the
 * page orders them with `selectUnfinishedCheckouts`), each with the
 * day of their latest checkout in the browser's time zone. Shows nothing for
 * an empty list. The heading shows `totalCount`, which a search can leave
 * above the rows listed.
 */
export function UnfinishedCheckoutList({
  matchingCustomers,
  totalCount,
}: {
  matchingCustomers: UnfinishedCustomer[];
  totalCount: number;
}) {
  const visitorTimeZone = useVisitorTimeZone();
  if (matchingCustomers.length === 0) return null;
  return (
    <section className="mt-12">
      <h2 id={unfinishedHeadingId} className="font-heading text-h3">
        Unfinished checkouts ({totalCount})
      </h2>
      <p className="mt-2 text-muted-foreground">
        Started a checkout and never paid.
      </p>
      <ul aria-labelledby={unfinishedHeadingId} className="mt-4 space-y-3">
        {matchingCustomers.map((customer) => (
          <UnfinishedCheckoutRow
            key={customer.id}
            customer={customer}
            timeZone={visitorTimeZone}
          />
        ))}
      </ul>
    </section>
  );
}
