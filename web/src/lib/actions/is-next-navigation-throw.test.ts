import { notFound, redirect } from "next/navigation";
import { describe, expect, it } from "vitest";

import { isNextNavigationThrow } from "./is-next-navigation-throw";

/** What the callback threw, so a test can hand Next's real throw to the check. */
function thrownBy(throwing: () => unknown): unknown {
  try {
    throwing();
  } catch (thrown) {
    return thrown;
  }
  throw new Error("expected the callback to throw");
}

describe("isNextNavigationThrow", () => {
  it("recognises the throw from redirect()", () => {
    expect(
      isNextNavigationThrow(thrownBy(() => redirect("/admin/login"))),
    ).toBe(true);
  });

  it("recognises the throw from notFound()", () => {
    expect(isNextNavigationThrow(thrownBy(() => notFound()))).toBe(true);
  });

  it("rejects a plain Error", () => {
    expect(isNextNavigationThrow(new Error("offline"))).toBe(false);
  });

  it("rejects a thrown value that is not an Error", () => {
    expect(isNextNavigationThrow("offline")).toBe(false);
  });
});
