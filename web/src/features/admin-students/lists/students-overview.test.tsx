import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { AdminCustomer } from "@/lib/types";

import { selectStudents, selectUnfinishedCheckouts } from "./customer-groups";
import { StudentsOverview } from "./students-overview";

vi.mock("../subscription/bulk-email-subscription.action", () => ({
  unsubscribeFromBulkEmailAction: vi.fn(),
  resubscribeToBulkEmailAction: vi.fn(),
}));

function enrollmentOn(enrolledAt: string, suspendedAt: string | null = null) {
  return {
    course: { id: `course-${enrolledAt}`, name: "Course" },
    enrolledAt,
    revokedAt: null,
    suspendedAt,
  };
}

function makeCustomer(
  name: string,
  overrides: Partial<AdminCustomer> = {},
): AdminCustomer {
  const [firstName] = name.split(" ");
  return {
    id: `id-${firstName}`,
    name,
    email: `${firstName.toLowerCase()}@example.com`,
    latestCheckoutStartedAt: null,
    bulkEmailUnsubscribedAt: null,
    enrollments: [enrollmentOn("2026-11-01T10:00:00Z")],
    ...overrides,
  };
}

const unsubscribedAt = "2026-11-04T09:00:00Z";

// Subscribed, given in none of the four orders:
// newest: Bea Cole, Cy Dunn, Ann Ames, Zed Zane
// most courses: Zed Zane, Cy Dunn, Bea Cole, Ann Ames
// name: Ann Ames, Bea Cole, Cy Dunn, Zed Zane
// good standing: Cy Dunn, Ann Ames, Zed Zane, Bea Cole (Bea is suspended)
const ann = makeCustomer("Ann Ames");
const zed = makeCustomer("Zed Zane", {
  enrollments: [
    enrollmentOn("2026-10-01T10:00:00Z"),
    enrollmentOn("2026-09-01T10:00:00Z"),
    enrollmentOn("2026-08-01T10:00:00Z"),
  ],
});
const bea = makeCustomer("Bea Cole", {
  enrollments: [enrollmentOn("2026-11-05T10:00:00Z", "2026-11-06T10:00:00Z")],
});
const cy = makeCustomer("Cy Dunn", {
  enrollments: [
    enrollmentOn("2026-11-03T10:00:00Z"),
    enrollmentOn("2026-07-01T10:00:00Z"),
  ],
});
// Unsubscribed:
// newest and good standing: Fay Fox, Abe Ames; most courses and name: Abe Ames, Fay Fox
const fay = makeCustomer("Fay Fox", {
  bulkEmailUnsubscribedAt: unsubscribedAt,
  enrollments: [enrollmentOn("2026-11-02T10:00:00Z")],
});
const abe = makeCustomer("Abe Ames", {
  bulkEmailUnsubscribedAt: unsubscribedAt,
  enrollments: [
    enrollmentOn("2026-10-02T10:00:00Z"),
    enrollmentOn("2026-09-02T10:00:00Z"),
  ],
});
// Unfinished checkouts, newest checkout first: Uri Katz, Tal Ben.
const tal = makeCustomer("Tal Ben", {
  enrollments: [],
  latestCheckoutStartedAt: "2026-11-03T10:00:00Z",
});
const uri = makeCustomer("Uri Katz", {
  enrollments: [],
  latestCheckoutStartedAt: "2026-11-06T10:00:00Z",
});

function renderOverview(customers: AdminCustomer[]) {
  render(
    <StudentsOverview
      allStudents={selectStudents(customers)}
      unfinishedCheckouts={selectUnfinishedCheckouts(customers)}
    />,
  );
  return userEvent.setup();
}

const everyone = [ann, zed, bea, cy, fay, abe, tal, uri];

const knownNames = everyone.map((customer) => customer.name);

/** The row's customer name: the known name its text starts with. */
function nameStartingRow(rowText: string) {
  return knownNames.find((name) => rowText.startsWith(name));
}

function namesIn(listName: RegExp) {
  const list = screen.getByRole("list", { name: listName });
  return within(list)
    .getAllByRole("listitem")
    .filter((row) => row.parentElement === list)
    .map((row) => nameStartingRow(row.textContent ?? ""));
}

const studentNames = () => namesIn(/^Students \(/);
const unsubscribedNames = () => namesIn(/^Unsubscribed \(/);
const unfinishedNames = () => namesIn(/^Unfinished checkouts \(/);
const sortByMenu = () => screen.getByRole("combobox", { name: "Sort by" });

async function pickOrder(
  user: ReturnType<typeof userEvent.setup>,
  label: string,
) {
  await user.click(sortByMenu());
  await user.click(await screen.findByRole("option", { name: label }));
}

const newestFirstStudents = ["Bea Cole", "Cy Dunn", "Ann Ames", "Zed Zane"];

describe("StudentsOverview", () => {
  it("counts the subscribed students in the heading", () => {
    renderOverview(everyone);

    expect(
      screen.getByRole("heading", { level: 1, name: "Students (4)" }),
    ).toBeInTheDocument();
  });

  it("reads Newest enrolled first and lists the newest enrolled first on first load", () => {
    renderOverview(everyone);

    expect(sortByMenu()).toHaveTextContent("Newest enrolled first");
    expect(studentNames()).toEqual(newestFirstStudents);
    expect(unsubscribedNames()).toEqual(["Fay Fox", "Abe Ames"]);
  });

  it.each([
    [
      "Most courses first",
      ["Zed Zane", "Cy Dunn", "Bea Cole", "Ann Ames"],
      ["Abe Ames", "Fay Fox"],
    ],
    [
      "Name A–Z",
      ["Ann Ames", "Bea Cole", "Cy Dunn", "Zed Zane"],
      ["Abe Ames", "Fay Fox"],
    ],
    [
      "Good standing first",
      ["Cy Dunn", "Ann Ames", "Zed Zane", "Bea Cole"],
      ["Fay Fox", "Abe Ames"],
    ],
  ])(
    "puts Students and Unsubscribed in %s order",
    async (label, expectedStudents, expectedUnsubscribed) => {
      const user = renderOverview(everyone);

      await pickOrder(user, label);

      expect(sortByMenu()).toHaveTextContent(label);
      expect(studentNames()).toEqual(expectedStudents);
      expect(unsubscribedNames()).toEqual(expectedUnsubscribed);
    },
  );

  it("returns to newest first when the admin picks it again", async () => {
    const user = renderOverview(everyone);
    await pickOrder(user, "Name A–Z");

    await pickOrder(user, "Newest enrolled first");

    expect(studentNames()).toEqual(newestFirstStudents);
  });

  it("keeps Unfinished checkouts newest checkout first on first load", () => {
    renderOverview(everyone);

    expect(unfinishedNames()).toEqual(["Uri Katz", "Tal Ben"]);
  });

  it.each(["Most courses first", "Name A–Z", "Good standing first"])(
    "keeps Unfinished checkouts newest checkout first after picking %s",
    async (label) => {
      const user = renderOverview(everyone);

      await pickOrder(user, label);

      expect(unfinishedNames()).toEqual(["Uri Katz", "Tal Ben"]);
    },
  );

  it("keeps the chosen order while a search narrows the rows", async () => {
    const user = renderOverview(everyone);
    await pickOrder(user, "Name A–Z");

    await user.type(
      screen.getByRole("textbox", { name: "Search by name or email" }),
      "n",
    );

    // Newest first would read Cy Dunn, Ann Ames, Zed Zane.
    expect(studentNames()).toEqual(["Ann Ames", "Cy Dunn", "Zed Zane"]);
  });

  describe("Copy and Show addresses", () => {
    it("copy the good-standing students in the shown order", async () => {
      const user = renderOverview(everyone);
      await pickOrder(user, "Name A–Z");

      await user.click(
        screen.getByRole("button", { name: "Copy 3 addresses" }),
      );

      await expect(navigator.clipboard.readText()).resolves.toBe(
        "ann@example.com, cy@example.com, zed@example.com",
      );
    });

    it("lists the addresses in the shown order in the popup", async () => {
      const user = renderOverview(everyone);
      await pickOrder(user, "Most courses first");

      await user.click(screen.getByRole("button", { name: "Show addresses" }));

      expect(
        await screen.findByRole("textbox", { name: /addresses/i }),
      ).toHaveValue("zed@example.com, cy@example.com, ann@example.com");
    });

    it("clear an earlier Copied note when a re-sort changes the address order", async () => {
      const user = renderOverview(everyone);
      await user.click(
        screen.getByRole("button", { name: "Copy 3 addresses" }),
      );
      expect(screen.getByText(/^Copied 3 addresses/)).toBeVisible();

      await pickOrder(user, "Name A–Z");

      expect(screen.queryByText(/^Copied 3 addresses/)).toBeNull();
    });
  });

  it("shows no menu when there are no students", () => {
    renderOverview([tal, uri]);

    expect(screen.queryByRole("combobox", { name: "Sort by" })).toBeNull();
    expect(screen.getByText("No students yet.")).toBeInTheDocument();
  });

  it("shows the menu and orders Unsubscribed when everyone unsubscribed", async () => {
    const user = renderOverview([fay, abe]);
    expect(unsubscribedNames()).toEqual(["Fay Fox", "Abe Ames"]);

    await pickOrder(user, "Most courses first");

    expect(unsubscribedNames()).toEqual(["Abe Ames", "Fay Fox"]);
    expect(
      screen.getByRole("heading", { level: 1, name: "Students (0)" }),
    ).toBeInTheDocument();
  });
});
