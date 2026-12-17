import { describe, expect, it } from "vitest";

import { adminCustomers } from "@/mocks/fixtures/admin-students";
import type { AdminCustomer } from "@/lib/types";

import { isInGoodStanding } from "./student-standing";

type CustomerEnrollment = AdminCustomer["enrollments"][number];

const course = { id: "e2b4a6c8-3d15-4f97-8a0b-1c2d3e4f5a67", name: "Intro" };
const active: CustomerEnrollment = {
  course,
  enrolledAt: "2026-10-01T10:00:00Z",
  revokedAt: null,
  suspendedAt: null,
};
const unenrolled = { ...active, revokedAt: "2026-11-01T10:00:00Z" };
const suspended = { ...active, suspendedAt: "2026-11-05T09:00:00Z" };

function customerNamed(name: string) {
  const customer = adminCustomers.find((each) => each.name === name);
  if (customer === undefined) throw new Error(`No fixture named ${name}`);
  return customer;
}

function customerWith(enrollments: CustomerEnrollment[]): AdminCustomer {
  return { ...customerNamed("Sam Ortiz"), enrollments };
}

describe("isInGoodStanding", () => {
  it("counts a student whose every enrollment is Active", () => {
    expect(isInGoodStanding(customerNamed("Sam Ortiz"))).toBe(true);
  });

  it("counts a student who is only un-enrolled, since nothing is suspended (Ben)", () => {
    expect(isInGoodStanding(customerNamed("Ben Shaw"))).toBe(true);
  });

  it("rejects a student with a suspended enrollment, even beside an Active one", () => {
    expect(isInGoodStanding(customerWith([suspended, active]))).toBe(false);
  });

  it("rejects a student with a suspended enrollment beside an un-enrolled one", () => {
    expect(isInGoodStanding(customerWith([unenrolled, suspended]))).toBe(false);
  });

  it("rejects a customer with no enrollments, who is no student (Tal)", () => {
    expect(isInGoodStanding(customerNamed("Tal Ben"))).toBe(false);
  });

  // The API lists enrollments in deleted courses with the same shape and no
  // deleted flag, so a suspension there counts like any other.
  it("counts a suspension in a course the shop no longer lists", () => {
    const deletedCourse = {
      id: "00000000-0000-4000-8000-000000000000",
      name: "Old course",
    };
    expect(
      isInGoodStanding(
        customerWith([active, { ...suspended, course: deletedCourse }]),
      ),
    ).toBe(false);
  });
});
