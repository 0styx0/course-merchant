import { render, screen } from "@testing-library/react";
import { cookies } from "next/headers";
import { describe, expect, it, vi } from "vitest";

import LoginPage, { metadata } from "./page";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => null }));
vi.mock("@/features/admin-auth/sign-in/sign-in.action", () => ({
  signInAction: vi.fn(),
}));

describe("admin login page", () => {
  it("renders the wordmark header, its own main, the Sign in. heading and the form", () => {
    render(<LoginPage />);

    expect(screen.getByRole("banner")).toHaveTextContent(
      "Embodying Emptiness · Admin",
    );
    const main = screen.getByRole("main");
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "Sign in." }),
    ).toBeVisible();
    expect(main).toContainElement(screen.getByLabelText("Email"));
    expect(main).toContainElement(screen.getByLabelText("Password"));
    expect(screen.getByRole("button", { name: "Sign in" })).toBeVisible();
  });

  it("titles itself Sign in and asks search engines to skip it", () => {
    expect(metadata.title).toBe("Sign in");
    expect(metadata.robots).toEqual({ index: false });
  });

  it("reads no cookie", () => {
    render(<LoginPage />);

    expect(screen.getByRole("heading", { name: "Sign in." })).toBeVisible();
    expect(cookies).not.toHaveBeenCalled();
  });
});
