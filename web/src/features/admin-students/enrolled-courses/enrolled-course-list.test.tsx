import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { adminCustomers } from "@/mocks/fixtures/admin-students";
import type { AdminCustomer } from "@/lib/types";

import { EnrolledCourseList } from "./enrolled-course-list";

type Enrollment = AdminCustomer["enrollments"][number];

function enrollmentsOf(name: string): Enrollment[] {
  return adminCustomers.find((student) => student.name === name)!.enrollments;
}

function renderList(enrollments: Enrollment[], timeZone?: string) {
  render(<EnrolledCourseList enrollments={enrollments} timeZone={timeZone} />);
  return screen.getByRole("group");
}

// Each course as its name line and, when it has one, its indented detail line.
function courseLines() {
  return screen
    .getAllByRole("listitem")
    .map((course) =>
      Array.from(course.children).map((line) => line.textContent),
    );
}

describe("EnrolledCourseList", () => {
  it("starts closed", () => {
    const opener = renderList(enrollmentsOf("Sam Ortiz"), "UTC");

    expect(opener).not.toHaveAttribute("open");
  });

  it("opens on a click on the count and closes on a second", async () => {
    const opener = renderList(enrollmentsOf("Sam Ortiz"), "UTC");

    await userEvent.click(screen.getByText("3 courses"));
    expect(opener).toHaveAttribute("open");
    await userEvent.click(screen.getByText("3 courses"));
    expect(opener).not.toHaveAttribute("open");
  });

  it("lists each course with its day under its name, in the order given", async () => {
    renderList(enrollmentsOf("Sam Ortiz"), "UTC");

    await userEvent.click(screen.getByText("3 courses"));
    expect(courseLines()).toEqual([
      ["React Fundamentals", "Nov 9, 2026"],
      ["Intro to TypeScript", "Oct 2, 2026"],
      ["CSS Layout", "Sep 1, 2026"],
    ]);
  });

  it("keeps the day line on one line, indented", () => {
    renderList(enrollmentsOf("Lee Park"), "UTC");

    expect(screen.getByText("Oct 30, 2026", { exact: false })).toHaveClass(
      "whitespace-nowrap",
      "pl-4",
    );
  });

  it("opens the same way for one course", async () => {
    const opener = renderList(enrollmentsOf("Noa Levi"), "UTC");

    await userEvent.click(screen.getByText("1 course"));
    expect(opener).toHaveAttribute("open");
    expect(courseLines()).toHaveLength(1);
  });

  it("adds a grey Suspended after the day of a suspended course", () => {
    renderList(enrollmentsOf("Lee Park"), "UTC");

    expect(courseLines()).toEqual([
      ["Intro to TypeScript", "Oct 30, 2026 · Suspended"],
    ]);
    expect(screen.getByText("Suspended")).toHaveClass("text-muted-foreground");
  });

  it("adds a grey Un-enrolled after the day of an un-enrolled course", () => {
    renderList(enrollmentsOf("Ben Shaw"), "UTC");

    expect(courseLines()).toEqual([
      ["CSS Layout", "Oct 27, 2026 · Un-enrolled"],
    ]);
    expect(screen.getByText("Un-enrolled")).toHaveClass(
      "text-muted-foreground",
    );
  });

  it("adds no word to an active course", () => {
    renderList(enrollmentsOf("Noa Levi"), "UTC");

    expect(courseLines()).toEqual([["React Fundamentals", "Nov 7, 2026"]]);
  });

  it("reads Suspended for a course both suspended and un-enrolled", () => {
    const [leeEnrollment] = enrollmentsOf("Lee Park");
    renderList(
      [{ ...leeEnrollment, revokedAt: "2026-11-06T09:00:00Z" }],
      "UTC",
    );

    expect(courseLines()).toEqual([
      ["Intro to TypeScript", "Oct 30, 2026 · Suspended"],
    ]);
  });

  it("shows no detail line for an active course before the time zone is known", () => {
    renderList(enrollmentsOf("Noa Levi"));

    expect(courseLines()).toEqual([["React Fundamentals"]]);
  });

  it("shows only the mark under the name before the time zone is known", () => {
    renderList(enrollmentsOf("Lee Park"));

    expect(courseLines()).toEqual([["Intro to TypeScript", "Suspended"]]);
  });

  it("gives the count a 44px touch target", () => {
    renderList(enrollmentsOf("Sam Ortiz"), "UTC");

    expect(screen.getByText("3 courses").closest("summary")).toHaveClass(
      "min-h-11",
    );
  });
});
