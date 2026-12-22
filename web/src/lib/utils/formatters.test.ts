import { describe, expect, it } from "vitest";

import {
  dateOnlyFormatter,
  formatAdminDay,
  formatDateTime,
  formatPrice,
} from "./formatters";

describe("formatPrice", () => {
  it.each([
    [9900, "$99"],
    [100, "$1"],
    [4950, "$49.50"],
    [50, "$0.50"],
    [0, "Free"],
  ])("writes %i USD cents as %s", (amount, expected) => {
    expect(formatPrice(amount, "USD")).toBe(expected);
  });

  it("keeps the symbol of another currency", () => {
    expect(formatPrice(9900, "EUR")).toBe("€99");
  });
});

describe("formatDateTime", () => {
  it("writes the moment in the given zone with a plain space before PM", () => {
    expect(
      formatDateTime(Date.parse("2030-10-01T18:00:00Z"), "America/New_York"),
    ).toBe("Oct 1, 2030, 2:00 PM");
  });
});

describe("dateOnlyFormatter", () => {
  const moment = new Date("2030-10-02T02:00:00Z");

  it.each([
    ["en-US", "Oct 1, 2030"],
    ["en-GB", "1 Oct 2030"],
  ])(
    "writes the date in the %s locale and the given zone",
    (locale, expected) => {
      expect(dateOnlyFormatter("America/New_York", locale).format(moment)).toBe(
        expected,
      );
    },
  );
});

describe("formatAdminDay", () => {
  it.each([
    ["America/New_York", "Nov 9, 2026"],
    ["Europe/London", "Nov 10, 2026"],
  ])("writes the day in %s as %s", (timeZone, expected) => {
    expect(formatAdminDay("2026-11-10T02:00:00Z", timeZone)).toBe(expected);
  });
});
