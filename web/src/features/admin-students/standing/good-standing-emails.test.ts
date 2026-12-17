import { describe, expect, it } from "vitest";

import { adminCustomers } from "@/mocks/fixtures/admin-students";

import { goodStandingEmails } from "./good-standing-emails";

describe("goodStandingEmails", () => {
  it("lists the addresses of students in good standing in the API's order, un-enrolled Ben included", () => {
    expect(goodStandingEmails(adminCustomers)).toEqual([
      "sam@example.com",
      "noa@example.com",
      "ben@example.com",
      "dana@example.com",
    ]);
  });

  it("leaves out Lee, who is suspended, and Tal, who has no enrollment", () => {
    const addresses = goodStandingEmails(adminCustomers);

    expect(addresses).not.toContain("lee@example.com");
    expect(addresses).not.toContain("tal@example.com");
  });

  it("is empty when nobody is in good standing", () => {
    expect(goodStandingEmails([])).toEqual([]);
  });
});
