import { describe, expect, it } from "vitest";

import type { AdminCustomer } from "@/lib/types";
import { adminCustomers } from "@/mocks/fixtures/admin-students";

import { studentsInListOrder } from "./students-in-list-order";

const [samWithThreeCourses] = adminCustomers;
const [samEnrollment] = samWithThreeCourses.enrollments;

/** A student whose enrollments started at the given times, newest first. */
function studentEnrolledAt(
  name: string,
  enrolledTimes: readonly string[],
  suspendedAt: string | null = null,
): AdminCustomer {
  return {
    ...samWithThreeCourses,
    name,
    enrollments: enrolledTimes.map((enrolledAt) => ({
      ...samEnrollment,
      enrolledAt,
      suspendedAt,
    })),
  };
}

function namesIn(students: readonly AdminCustomer[]) {
  return students.map((student) => student.name);
}

const olderBuyer = studentEnrolledAt("Ada", ["2026-10-01T10:00:00Z"]);
const returningBuyer = studentEnrolledAt("Ben", [
  "2026-11-20T10:00:00Z",
  "2026-09-01T10:00:00Z",
]);
const newerCustomer = studentEnrolledAt("Cy", ["2026-11-10T10:00:00Z"]);

describe("studentsInListOrder", () => {
  describe("newest", () => {
    it("lists by each student's newest enrollment, so a returning buyer rises first", () => {
      expect(
        namesIn(
          studentsInListOrder(
            [olderBuyer, newerCustomer, returningBuyer],
            "newest",
          ),
        ),
      ).toEqual(["Ben", "Cy", "Ada"]);
    });

    it("keeps the given order for students enrolled at the same time", () => {
      const sameTime = ["2026-11-01T10:00:00Z"];
      const students = [
        studentEnrolledAt("Zoe", sameTime),
        studentEnrolledAt("Amy", sameTime),
      ];
      expect(namesIn(studentsInListOrder(students, "newest"))).toEqual([
        "Zoe",
        "Amy",
      ]);
    });
  });

  describe("most-courses", () => {
    it("lists the student with the most enrollments first, even when enrolled longer ago", () => {
      const twoOldCourses = studentEnrolledAt("Dov", [
        "2026-08-01T10:00:00Z",
        "2026-07-01T10:00:00Z",
      ]);
      expect(
        namesIn(
          studentsInListOrder([newerCustomer, twoOldCourses], "most-courses"),
        ),
      ).toEqual(["Dov", "Cy"]);
    });

    it("lists equal counts newest enrolled first", () => {
      expect(
        namesIn(
          studentsInListOrder([olderBuyer, newerCustomer], "most-courses"),
        ),
      ).toEqual(["Cy", "Ada"]);
    });
  });

  describe("name", () => {
    it("sorts lower-case and accented names among their letters", () => {
      const students = [
        studentEnrolledAt("Frank", ["2026-11-01T10:00:00Z"]),
        studentEnrolledAt("Élodie", ["2026-11-02T10:00:00Z"]),
        studentEnrolledAt("ben", ["2026-11-03T10:00:00Z"]),
        studentEnrolledAt("Carl", ["2026-11-04T10:00:00Z"]),
        studentEnrolledAt("Dan", ["2026-11-05T10:00:00Z"]),
      ];
      expect(namesIn(studentsInListOrder(students, "name"))).toEqual([
        "ben",
        "Carl",
        "Dan",
        "Élodie",
        "Frank",
      ]);
    });

    it("lists equal names newest enrolled first", () => {
      const students = [
        studentEnrolledAt("Ada", ["2026-10-01T10:00:00Z"]),
        studentEnrolledAt("Ada", ["2026-11-01T10:00:00Z"]),
      ];
      expect(
        studentsInListOrder(students, "name").map(
          (student) => student.enrollments[0].enrolledAt,
        ),
      ).toEqual(["2026-11-01T10:00:00Z", "2026-10-01T10:00:00Z"]);
    });
  });

  describe("good-standing", () => {
    it("lists students in good standing first, each group newest enrolled first", () => {
      const suspended = "2026-11-25T10:00:00Z";
      const students = [
        olderBuyer,
        studentEnrolledAt("Sue", ["2026-11-01T10:00:00Z"], suspended),
        newerCustomer,
        studentEnrolledAt("Tim", ["2026-11-15T10:00:00Z"], suspended),
      ];
      expect(namesIn(studentsInListOrder(students, "good-standing"))).toEqual([
        "Cy",
        "Ada",
        "Tim",
        "Sue",
      ]);
    });
  });

  it("leaves the given list as it was", () => {
    const students = [olderBuyer, newerCustomer, returningBuyer];
    studentsInListOrder(students, "newest");
    expect(namesIn(students)).toEqual(["Ada", "Cy", "Ben"]);
  });
});
