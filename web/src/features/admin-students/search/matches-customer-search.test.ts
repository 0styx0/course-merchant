import { describe, expect, it } from "vitest";

import { matchesCustomerSearch } from "./matches-customer-search";

const dana = { name: "Dana Cohen", email: "dana@example.com" };
const tal = { name: "Tal Ben", email: "tal@example.com" };
const jose = { name: "José Ruiz", email: "ruiz@example.com" };

describe("matchesCustomerSearch", () => {
  it("matches part of the name in any case", () => {
    expect(matchesCustomerSearch(dana, "COHEN")).toBe(true);
  });

  it("matches part of the email", () => {
    expect(matchesCustomerSearch(tal, "TAL@")).toBe(true);
  });

  it("matches everyone when the text is blank or only spaces", () => {
    expect(matchesCustomerSearch(dana, "")).toBe(true);
    expect(matchesCustomerSearch(dana, "   ")).toBe(true);
  });

  it("ignores spaces around the text", () => {
    expect(matchesCustomerSearch(dana, " dana ")).toBe(true);
  });

  it("matches no one when the text is in neither name nor email", () => {
    expect(matchesCustomerSearch(dana, "zzz")).toBe(false);
  });

  it("treats an accented letter as a different letter", () => {
    expect(matchesCustomerSearch(jose, "jose")).toBe(false);
  });
});
