import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { AdminCustomer } from "@/lib/types";
import {
  selectUnfinishedCheckouts,
  selectStudents,
} from "../lists/customer-groups";
import { SearchableStudentLists } from "./searchable-student-lists";

vi.mock("../subscription/bulk-email-subscription.action", () => ({
  unsubscribeFromBulkEmailAction: vi.fn(),
  resubscribeToBulkEmailAction: vi.fn(),
}));

const someEnrollment = {
  course: { id: "course-id", name: "Course" },
  enrolledAt: "2026-11-01T10:00:00Z",
  revokedAt: null,
  suspendedAt: null,
};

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
    enrollments: [someEnrollment],
    ...overrides,
  };
}

// Four subscribed students, one unsubscribed (Dana) and one unfinished checkout (Tal): six rows.
const sam = makeCustomer("Sam Ortiz");
const subscribedStudents = [
  sam,
  makeCustomer("Noa Levi"),
  makeCustomer("Lee Park"),
  makeCustomer("Ben Shaw"),
];
const dana = makeCustomer("Dana Cohen", {
  bulkEmailUnsubscribedAt: "2026-11-04T09:00:00Z",
});
const tal = makeCustomer("Tal Ben", { enrollments: [] });
const allStudents = selectStudents([...subscribedStudents, dana, tal]);
const unfinishedCheckouts = selectUnfinishedCheckouts([
  ...subscribedStudents,
  dana,
  tal,
]);
const rowCount = 6;
const studentsHeading = "Students (4)";

function renderLists(students = allStudents, unfinished = unfinishedCheckouts) {
  render(
    <>
      <h1 id="students-heading">
        Students (
        {
          students.filter((student) => student.bulkEmailUnsubscribedAt === null)
            .length
        }
        )
      </h1>
      <SearchableStudentLists
        allStudents={students}
        unfinishedCheckouts={unfinished}
      />
    </>,
  );
  return userEvent.setup();
}

// A student row's opened courses are list items too, so count only each
// section list's own rows.
function rowsShown() {
  return screen
    .queryAllByRole("list", {
      name: /^(Students|Unsubscribed|Unfinished checkouts) \(/,
    })
    .flatMap((list) =>
      within(list)
        .getAllByRole("listitem")
        .filter((row) => row.parentElement === list),
    );
}

function searchBox() {
  return screen.getByRole("textbox", { name: "Search by name or email" });
}

describe("SearchableStudentLists", () => {
  it("shows an empty box and every list in full on first load", () => {
    renderLists();

    expect(searchBox()).toHaveValue("");
    expect(rowsShown()).toHaveLength(rowCount);
    expect(
      screen.getByRole("heading", { name: "Unsubscribed (1)" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Unfinished checkouts (1)" }),
    ).toBeInTheDocument();
  });

  it("shows no box and the unfinished checkouts unsearched when there are no students", () => {
    renderLists([], unfinishedCheckouts);

    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("No students yet.")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Unfinished checkouts (1)" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("status")).toBeEmptyDOMElement();
  });

  it("leaves only Dana, in Unsubscribed, after typing dana", async () => {
    const user = renderLists();

    await user.type(searchBox(), "dana");

    expect(rowsShown()).toHaveLength(1);
    expect(
      screen.getByRole("list", { name: "Unsubscribed (1)" }),
    ).toHaveTextContent("Dana Cohen");
    expect(screen.queryByRole("list", { name: studentsHeading })).toBeNull();
  });

  it("leaves only Tal, under Unfinished checkouts, after typing TAL@", async () => {
    const user = renderLists();

    await user.type(searchBox(), "TAL@");

    expect(rowsShown()).toHaveLength(1);
    expect(
      screen.getByRole("list", { name: "Unfinished checkouts (1)" }),
    ).toHaveTextContent("Tal Ben");
  });

  it("matches a name and an email", async () => {
    const user = renderLists();

    await user.type(searchBox(), "noa levi");
    expect(rowsShown()).toHaveLength(1);
    expect(
      screen.getByRole("list", { name: studentsHeading }),
    ).toHaveTextContent("Noa Levi");

    await user.clear(searchBox());
    await user.type(searchBox(), "lee@");
    expect(
      screen.getByRole("list", { name: studentsHeading }),
    ).toHaveTextContent("Lee Park");
    expect(rowsShown()).toHaveLength(1);
  });

  it("trims outer spaces from the typed text", async () => {
    const user = renderLists();

    await user.type(searchBox(), "  sam  ");

    expect(rowsShown()).toHaveLength(1);
    expect(rowsShown()[0]).toHaveTextContent("Sam Ortiz");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("shows everything and no no-match line for spaces only", async () => {
    const user = renderLists();

    await user.type(searchBox(), "   ");

    expect(rowsShown()).toHaveLength(rowCount);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("keeps the Unsubscribed and Unfinished totals while the lists narrow", async () => {
    const twoUnsubscribed = [
      { ...sam, bulkEmailUnsubscribedAt: "2026-11-04T09:00:00Z" },
      ...allStudents.filter((student) => student.id !== sam.id),
    ];
    const twoUnfinished = [
      ...unfinishedCheckouts,
      makeCustomer("Uri Katz", { enrollments: [] }),
    ];
    const user = renderLists(twoUnsubscribed, twoUnfinished);

    await user.type(searchBox(), "dana");
    expect(
      screen.getByRole("heading", { name: "Unsubscribed (2)" }),
    ).toBeInTheDocument();
    expect(rowsShown()).toHaveLength(1);

    await user.clear(searchBox());
    await user.type(searchBox(), "uri");
    expect(
      screen.getByRole("heading", { name: "Unfinished checkouts (2)" }),
    ).toBeInTheDocument();
    expect(rowsShown()).toHaveLength(1);
  });

  it("shows only the no-match line for text that matches no one", async () => {
    const user = renderLists();

    await user.type(searchBox(), "  zzz ");

    expect(rowsShown()).toHaveLength(0);
    expect(screen.queryByRole("heading", { name: /Unsubscribed/ })).toBeNull();
    expect(
      screen.queryByRole("heading", { name: /Unfinished checkouts/ }),
    ).toBeNull();
    expect(screen.queryByText("No subscribed students.")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent(
      "No one matches “zzz”.",
    );
  });

  it("removes the no-match line when the box is cleared", async () => {
    const user = renderLists();
    await user.type(searchBox(), "zzz");

    await user.clear(searchBox());

    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(rowsShown()).toHaveLength(rowCount);
  });

  it("says no subscribed students, then the no-match line, when everyone unsubscribed and nothing matches", async () => {
    const everyoneUnsubscribed = allStudents.map((student) => ({
      ...student,
      bulkEmailUnsubscribedAt: "2026-11-04T09:00:00Z",
    }));
    const user = renderLists(everyoneUnsubscribed);

    expect(screen.getByText("No subscribed students.")).toBeInTheDocument();
    await user.type(searchBox(), "zzz");

    expect(screen.getByText("No subscribed students.")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "No one matches “zzz”.",
    );
  });

  it("shows no no-match line when there are no students", () => {
    renderLists([], []);

    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  describe("Copy", () => {
    function copyButton(name: string) {
      return screen.getByRole("button", { name });
    }

    it("counts every subscribed student in good standing, plainly, with an empty or spaces-only box", async () => {
      const user = renderLists();
      expect(copyButton("Copy 4 addresses")).toBeEnabled();

      await user.type(searchBox(), "   ");

      expect(copyButton("Copy 4 addresses")).toBeEnabled();
    });

    it("counts only the matching students and says matching while a search is on", async () => {
      const user = renderLists();

      await user.type(searchBox(), "sam");
      expect(copyButton("Copy 1 matching address")).toBeEnabled();

      await user.clear(searchBox());
      await user.type(searchBox(), " @example ");
      expect(copyButton("Copy 4 matching addresses")).toBeEnabled();
    });

    it("leaves unsubscribed Dana out of the matching count", async () => {
      const user = renderLists();

      await user.type(searchBox(), "example");

      expect(
        screen.getByRole("button", { name: "Resubscribe Dana Cohen" }),
      ).toBeVisible();
      expect(copyButton("Copy 4 matching addresses")).toBeEnabled();
    });

    it("hides when no subscribed student matches, though Dana does", async () => {
      const user = renderLists();

      await user.type(searchBox(), "dana");

      expect(screen.queryByRole("button", { name: /^Copy/ })).toBeNull();
      expect(
        screen.queryByRole("button", { name: /^Show addresses/ }),
      ).toBeNull();
    });

    it("copies exactly the matching addresses, then says how many matched", async () => {
      const user = renderLists();
      await user.type(searchBox(), "noa");

      await user.click(copyButton("Copy 1 matching address"));

      await expect(navigator.clipboard.readText()).resolves.toBe(
        "noa@example.com",
      );
      expect(
        screen.getByText(
          "Copied 1 matching address. Paste it into Bcc, not To.",
        ),
      ).toBeVisible();
    });

    it("keeps the disabled note when the matching students are all suspended", async () => {
      const suspendedLee = makeCustomer("Lee Park", {
        enrollments: [
          { ...someEnrollment, suspendedAt: "2026-11-05T09:00:00Z" },
        ],
      });
      const user = renderLists(
        selectStudents([
          suspendedLee,
          ...subscribedStudents.slice(0, 2),
          dana,
          tal,
        ]),
      );

      await user.type(searchBox(), "lee");

      expect(copyButton("Copy 0 matching addresses")).toBeDisabled();
      expect(
        screen.getByText("No students in good standing to copy."),
      ).toBeVisible();
    });
  });
});
