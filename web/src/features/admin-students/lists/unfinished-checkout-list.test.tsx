import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { AdminCustomer } from "@/lib/types";
import { UnfinishedCheckoutList } from "./unfinished-checkout-list";

function makeUnfinishedCustomer(
  name: string,
  latestCheckoutStartedAt: string | null,
): AdminCustomer {
  return {
    id: `id-${name}`,
    name,
    email: `${name.toLowerCase()}@example.com`,
    latestCheckoutStartedAt,
    bulkEmailUnsubscribedAt: null,
    enrollments: [],
  };
}

describe("UnfinishedCheckoutList", () => {
  it("counts the customers and says they never paid, in grey", () => {
    render(
      <UnfinishedCheckoutList
        matchingCustomers={[
          makeUnfinishedCustomer("Tal", "2026-11-03T16:00:00Z"),
          makeUnfinishedCustomer("Moe", "2026-10-01T09:00:00Z"),
        ]}
        totalCount={2}
      />,
    );

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Unfinished checkouts (2)",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Started a checkout and never paid.")).toHaveClass(
      "text-muted-foreground",
    );
  });

  it("reads each row as name, email and the checkout day in the browser's zone", () => {
    render(
      <UnfinishedCheckoutList
        matchingCustomers={[
          makeUnfinishedCustomer("Tal", "2026-11-03T16:00:00Z"),
          makeUnfinishedCustomer("Moe", "2026-10-01T09:00:00Z"),
        ]}
        totalCount={2}
      />,
    );

    // 16:00 UTC on Nov 3 is already Nov 4 in Pacific/Chatham, the test zone.
    const rows = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      "Tal · tal@example.com · Nov 4, 2026",
      "Moe · moe@example.com · Oct 1, 2026",
    ]);
  });

  it("shows no date for a customer with no checkout time", () => {
    render(
      <UnfinishedCheckoutList
        matchingCustomers={[makeUnfinishedCustomer("Tal", null)]}
        totalCount={1}
      />,
    );

    const row = within(screen.getByRole("list")).getByRole("listitem");
    expect(row.textContent).toBe("Tal · tal@example.com");
  });

  it("renders no button, so an unfinished checkout cannot be unsubscribed", () => {
    render(
      <UnfinishedCheckoutList
        matchingCustomers={[
          makeUnfinishedCustomer("Tal", "2026-11-03T16:00:00Z"),
        ]}
        totalCount={1}
      />,
    );

    expect(
      within(screen.getByRole("list")).getByRole("listitem"),
    ).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders nothing when no customer is given, even with a total", () => {
    const { container } = render(
      <UnfinishedCheckoutList matchingCustomers={[]} totalCount={3} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("heads the list with the total count while listing only the customers given", () => {
    render(
      <UnfinishedCheckoutList
        matchingCustomers={[
          makeUnfinishedCustomer("Tal", "2026-11-03T16:00:00Z"),
        ]}
        totalCount={5}
      />,
    );

    expect(
      screen.getByRole("list", { name: "Unfinished checkouts (5)" }),
    ).toHaveTextContent("Tal");
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });
});
