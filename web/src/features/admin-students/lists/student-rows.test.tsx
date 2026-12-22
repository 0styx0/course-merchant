import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useVisitorTimeZone } from "@/features/courses/course-time/use-visitor-time-zone";

import { adminCustomers } from "@/mocks/fixtures/admin-students";

import { StudentRows } from "./student-rows";

vi.mock("../subscription/bulk-email-subscription.action", () => ({
  unsubscribeFromBulkEmailAction: vi.fn(),
  resubscribeToBulkEmailAction: vi.fn(),
}));

vi.mock("@/features/courses/course-time/use-visitor-time-zone", () => ({
  useVisitorTimeZone: vi.fn(),
}));

function findStudent(name: string) {
  return adminCustomers.find((student) => student.name === name)!;
}

function renderRows(names: string[]) {
  return render(
    <>
      <h2 id="heading">Students</h2>
      <StudentRows students={names.map(findStudent)} headingId="heading" />
    </>,
  );
}

function rowOf(name: string) {
  return screen.getByText(name).closest("li")!;
}

describe("StudentRows", () => {
  beforeEach(() => {
    vi.mocked(useVisitorTimeZone).mockReturnValue("UTC");
  });

  it("gives each student a button, Unsubscribe or Resubscribe by their state", () => {
    renderRows(["Sam Ortiz", "Dana Cohen"]);

    expect(
      screen.getByRole("button", { name: "Unsubscribe Sam Ortiz" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Resubscribe Dana Cohen" }),
    ).toBeInTheDocument();
  });

  it("says 1 course for one enrollment and 3 courses for three", () => {
    renderRows(["Sam Ortiz", "Noa Levi"]);

    expect(within(rowOf("Sam Ortiz")).getByText("3 courses")).toBeVisible();
    expect(within(rowOf("Noa Levi")).getByText("1 course")).toBeVisible();
  });

  it("counts an un-enrolled and a suspended enrollment", () => {
    renderRows(["Ben Shaw", "Lee Park"]);

    expect(within(rowOf("Ben Shaw")).getByText("1 course")).toBeVisible();
    expect(within(rowOf("Lee Park")).getByText("1 course")).toBeVisible();
  });

  it("shows the day of the newest enrollment as Last enrolled", () => {
    renderRows(["Sam Ortiz"]);

    expect(rowOf("Sam Ortiz")).toHaveTextContent("Last enrolled Nov 9, 2026");
  });

  it("writes the day in the visitor's time zone", () => {
    vi.mocked(useVisitorTimeZone).mockReturnValue("Pacific/Chatham");
    renderRows(["Sam Ortiz"]);

    expect(rowOf("Sam Ortiz")).toHaveTextContent("Last enrolled Nov 10, 2026");
  });

  it("leaves out Last enrolled but keeps the count before the zone is known", () => {
    vi.mocked(useVisitorTimeZone).mockReturnValue(undefined);
    renderRows(["Sam Ortiz"]);

    expect(rowOf("Sam Ortiz")).toHaveTextContent("3 courses");
    expect(screen.queryByText(/Last enrolled/)).not.toBeInTheDocument();
  });

  it("shows the same words for an unsubscribed student", () => {
    renderRows(["Dana Cohen"]);

    expect(rowOf("Dana Cohen")).toHaveTextContent("2 courses");
    expect(rowOf("Dana Cohen")).toHaveTextContent("Last enrolled Nov 2, 2026");
  });

  it("opens the course list on both a subscribed and an unsubscribed row", async () => {
    renderRows(["Sam Ortiz", "Dana Cohen"]);

    await userEvent.click(within(rowOf("Sam Ortiz")).getByText("3 courses"));
    await userEvent.click(within(rowOf("Dana Cohen")).getByText("2 courses"));
    expect(within(rowOf("Sam Ortiz")).getAllByRole("listitem")).toHaveLength(3);
    expect(within(rowOf("Dana Cohen")).getAllByRole("listitem")).toHaveLength(
      2,
    );
  });
});
