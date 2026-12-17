import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  adminCourseWithEnrollment,
  adminCourseWithEveryStudentCase,
  everyStudentCaseEmail,
} from "@/mocks/fixtures/admin-courses";

import type { AdminCourse } from "@/lib/types";

import { StudentList } from "./student-list";

vi.mock("./unenroll/unenroll-student.action", () => ({
  unenrollStudentAction: vi.fn(),
}));

const courseId = adminCourseWithEveryStudentCase.id;
const everyStudent = adminCourseWithEveryStudentCase.enrollments;

// Cards come first in the page, then the table, so each name shows twice.
function namesInReadingOrder() {
  return screen
    .getAllByText(/^(Sam|Noa|Omar|Dana|Lee|Rina|Ari|Ben) \w+$/)
    .map((element) => element.textContent);
}

function cardNames() {
  return namesInReadingOrder().slice(0, everyStudent.length);
}

async function pickStudentOrder(orderLabel: string) {
  const user = userEvent.setup();
  await user.click(screen.getByRole("combobox", { name: "Sort by" }));
  await user.click(await screen.findByRole("option", { name: orderLabel }));
}

function studentListShowing(enrollments: AdminCourse["enrollments"]) {
  return (
    <StudentList
      courseId={courseId}
      enrollments={enrollments}
      timeZone="America/New_York"
    />
  );
}

const copyButtonName = "Copy active students' addresses";

function commaSeparatedEmails(studentNames: string[]) {
  return studentNames.map(everyStudentCaseEmail).join(", ");
}

const activeEmailsInApiOrder = commaSeparatedEmails([
  "Dana Cohen",
  "Omar Haddad",
  "Noa Levi",
  "Sam Ortiz",
]);

function copyButton() {
  return screen.getByRole("button", { name: copyButtonName });
}

function withSamUnenrolled() {
  return everyStudent.map((enrollment) =>
    enrollment.customer.name === "Sam Ortiz"
      ? { ...enrollment, revokedAt: "2026-11-16T15:00:00Z" }
      : enrollment,
  );
}

function activeStudentsOnly() {
  const activeEmails = activeEmailsInApiOrder.split(", ");
  return everyStudent.filter((enrollment) =>
    activeEmails.includes(enrollment.customer.email),
  );
}

function withoutActiveStudents() {
  const activeStudents = activeStudentsOnly();
  return everyStudent.filter(
    (enrollment) => !activeStudents.includes(enrollment),
  );
}

function renderEveryStudent() {
  return render(studentListShowing(everyStudent));
}

describe("StudentList", () => {
  it("counts every student in the heading, un-enrolled ones too", () => {
    render(
      <StudentList
        courseId={courseId}
        enrollments={adminCourseWithEveryStudentCase.enrollments}
        timeZone="America/New_York"
      />,
    );

    expect(
      screen.getByRole("heading", { level: 2, name: "Students (8)" }),
    ).toBeInTheDocument();
  });

  it("counts an un-enrolled student as a student", () => {
    const [adaEnrollment] = adminCourseWithEnrollment.enrollments;
    const unenrolledAda = {
      ...adaEnrollment,
      revokedAt: "2026-11-05T15:00:00Z",
    };

    render(
      <StudentList
        courseId={courseId}
        enrollments={[unenrolledAda]}
        timeZone="America/New_York"
      />,
    );

    expect(
      screen.getByRole("heading", { level: 2, name: "Students (1)" }),
    ).toBeInTheDocument();
  });

  it("reads Students (0) and says no students yet when nobody has enrolled", () => {
    render(
      <StudentList
        courseId={courseId}
        enrollments={[]}
        timeZone="America/New_York"
      />,
    );

    expect(
      screen.getByRole("heading", { level: 2, name: "Students (0)" }),
    ).toBeInTheDocument();
    expect(screen.getByText("No students yet.")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Sort by" })).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("draws the students as cards and as a table, for CSS to choose between", () => {
    render(
      <StudentList
        courseId={courseId}
        enrollments={adminCourseWithEveryStudentCase.enrollments}
        timeZone="America/New_York"
      />,
    );

    expect(screen.getAllByRole("list")[0].children).toHaveLength(8);
    expect(screen.getAllByRole("row")).toHaveLength(9);
  });

  it("offers Un-enroll in both the cards and the table", () => {
    const [adaEnrollment] = adminCourseWithEnrollment.enrollments;

    render(
      <StudentList
        courseId={courseId}
        enrollments={[adaEnrollment]}
        timeZone="America/New_York"
      />,
    );

    expect(
      screen.getAllByRole("button", { name: "Un-enroll Ada Lovelace" }),
    ).toHaveLength(2);
  });

  it("lists the students newest enrolled first in both the cards and the table", () => {
    const newestFirst = [
      "Sam Ortiz",
      "Noa Levi",
      "Omar Haddad",
      "Dana Cohen",
      "Lee Park",
      "Rina Gold",
      "Ari Stein",
      "Ben Shaw",
    ];

    render(
      <StudentList
        courseId={courseId}
        enrollments={adminCourseWithEveryStudentCase.enrollments}
        timeZone="America/New_York"
      />,
    );

    expect(namesInReadingOrder()).toEqual([...newestFirst, ...newestFirst]);
  });

  it("opens with Newest enrolled first in the Sort by menu", () => {
    renderEveryStudent();

    expect(screen.getByRole("combobox", { name: "Sort by" })).toHaveTextContent(
      "Newest enrolled first",
    );
  });

  it("reorders both the cards and the table when the admin picks an order", async () => {
    const oldestFirst = [
      "Ben Shaw",
      "Ari Stein",
      "Rina Gold",
      "Lee Park",
      "Dana Cohen",
      "Omar Haddad",
      "Noa Levi",
      "Sam Ortiz",
    ];
    renderEveryStudent();

    await pickStudentOrder("Oldest enrolled first");

    expect(namesInReadingOrder()).toEqual([...oldestFirst, ...oldestFirst]);
  });

  it("keeps the chosen order when the page re-renders with a newly un-enrolled student", async () => {
    const { rerender } = renderEveryStudent();
    await pickStudentOrder("Active first");

    rerender(studentListShowing(withSamUnenrolled()));

    expect(screen.getByRole("combobox", { name: "Sort by" })).toHaveTextContent(
      "Active first",
    );
    expect(cardNames()).toEqual([
      "Noa Levi",
      "Omar Haddad",
      "Dana Cohen",
      "Sam Ortiz",
      "Lee Park",
      "Rina Gold",
      "Ari Stein",
      "Ben Shaw",
    ]);
  });

  it("starts at Newest enrolled first on every mount, as after a reload", async () => {
    const { unmount } = renderEveryStudent();
    await pickStudentOrder("Needs attention first");
    unmount();

    renderEveryStudent();

    expect(screen.getByRole("combobox", { name: "Sort by" })).toHaveTextContent(
      "Newest enrolled first",
    );
    expect(cardNames()[0]).toBe("Sam Ortiz");
  });

  it("offers Copy active students' addresses when the course has students", () => {
    renderEveryStudent();

    expect(copyButton()).toBeInTheDocument();
  });

  it("hides the Copy button when nobody has enrolled", () => {
    render(studentListShowing([]));

    expect(screen.queryByRole("button", { name: copyButtonName })).toBeNull();
  });

  it("copies the Active students' addresses in the API's order", async () => {
    renderEveryStudent();

    await userEvent.setup().click(copyButton());

    await expect(navigator.clipboard.readText()).resolves.toBe(
      activeEmailsInApiOrder,
    );
  });

  it("copies the same text whichever order the admin picks", async () => {
    renderEveryStudent();
    await pickStudentOrder("Oldest enrolled first");

    await userEvent.setup().click(copyButton());

    await expect(navigator.clipboard.readText()).resolves.toBe(
      activeEmailsInApiOrder,
    );
  });

  it("clears the Copied note when an un-enroll changes the addresses", async () => {
    const { rerender } = renderEveryStudent();
    await userEvent.setup().click(copyButton());
    await screen.findByRole("status");

    rerender(studentListShowing(withSamUnenrolled()));

    expect(screen.queryByRole("status")).toBeNull();
  });

  it("copies the three addresses left after Sam is un-enrolled", async () => {
    render(studentListShowing(withSamUnenrolled()));

    await userEvent.setup().click(copyButton());

    await expect(navigator.clipboard.readText()).resolves.toBe(
      commaSeparatedEmails(["Dana Cohen", "Omar Haddad", "Noa Levi"]),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Copied all 3 active students' addresses. Paste them into Bcc, not To.",
    );
  });

  it("says the singular copied note when the course has one Active student", async () => {
    render(studentListShowing(activeStudentsOnly().slice(0, 1)));

    await userEvent.setup().click(copyButton());

    expect(screen.getByRole("status")).toHaveTextContent(
      "Copied all 1 active student's address.",
    );
  });

  it("disables the Copy button and says so when no student is Active", () => {
    render(studentListShowing(withoutActiveStudents()));

    expect(copyButton()).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent(
      "No active students to copy.",
    );
  });
});
