import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { adminCustomers } from "@/mocks/fixtures/admin-students";

import { StudentRows } from "./student-rows";

vi.mock("../subscription/bulk-email-subscription.action", () => ({
  unsubscribeFromBulkEmailAction: vi.fn(),
  resubscribeToBulkEmailAction: vi.fn(),
}));

describe("StudentRows", () => {
  it("gives each student a button, Unsubscribe or Resubscribe by their state", () => {
    const sam = adminCustomers.find((student) => student.name === "Sam Ortiz");
    const dana = adminCustomers.find(
      (student) => student.name === "Dana Cohen",
    );
    render(
      <>
        <h2 id="heading">Students</h2>
        <StudentRows students={[sam!, dana!]} headingId="heading" />
      </>,
    );

    expect(
      screen.getByRole("button", { name: "Unsubscribe Sam Ortiz" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Resubscribe Dana Cohen" }),
    ).toBeInTheDocument();
  });
});
