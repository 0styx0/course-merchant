import { describe, expect, it } from "vitest";

import { adminCustomers } from "@/mocks/fixtures/admin-students";

import { newestEnrollmentOf } from "./newest-enrollment";

const [samWithThreeCourses, noaWithOneCourse] = adminCustomers;

describe("newestEnrollmentOf", () => {
  it("gives the first of the API's enrollments, the newest", () => {
    expect(newestEnrollmentOf(samWithThreeCourses).enrolledAt).toBe(
      "2026-11-09T15:05:00Z",
    );
  });

  it("gives the only enrollment of a one-course student", () => {
    expect(newestEnrollmentOf(noaWithOneCourse).enrolledAt).toBe(
      "2026-11-07T10:05:00Z",
    );
  });
});
