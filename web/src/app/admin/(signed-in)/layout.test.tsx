import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => null }));
vi.mock("@/features/admin-auth/sign-out/sign-out.action", () => ({
  signOutAction: vi.fn(),
}));

import AdminSignedInLayout from "./layout";

describe("AdminSignedInLayout", () => {
  it("draws the admin header before the page's content and adds no main", () => {
    render(
      <AdminSignedInLayout>
        <main>Page content</main>
      </AdminSignedInLayout>,
    );

    const banner = screen.getByRole("banner");
    const pageMain = screen.getByRole("main");
    expect(banner.compareDocumentPosition(pageMain)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(screen.getAllByRole("main")).toHaveLength(1);
  });

  it("shows New course and Students in the header and the Menu button", async () => {
    const user = userEvent.setup();
    render(
      <AdminSignedInLayout>
        <main>Page content</main>
      </AdminSignedInLayout>,
    );

    const banner = screen.getByRole("banner");
    expect(
      within(banner).getByRole("link", { name: "New course" }),
    ).toHaveAttribute("href", "/admin/courses/new");
    expect(
      within(banner).getByRole("link", { name: "Students" }),
    ).toHaveAttribute("href", "/admin/students");

    await user.click(within(banner).getByRole("button", { name: "Menu" }));
    const sheet = await screen.findByRole("dialog", { name: "Menu" });
    expect(
      within(sheet).getByRole("link", { name: "New course" }),
    ).toBeVisible();
    expect(within(sheet).getByRole("link", { name: "Students" })).toBeVisible();
  });

  it("shows a Sign out button in the header and in the phone sheet", async () => {
    const user = userEvent.setup();
    render(
      <AdminSignedInLayout>
        <main>Page content</main>
      </AdminSignedInLayout>,
    );
    const banner = screen.getByRole("banner");
    expect(
      within(banner).getByRole("button", { name: "Sign out" }),
    ).toBeInTheDocument();

    await user.click(within(banner).getByRole("button", { name: "Menu" }));

    const phoneNav = within(
      await screen.findByRole("dialog", { name: "Menu" }),
    ).getByRole("navigation", { name: "Phone" });
    expect(
      within(phoneNav).getByRole("button", { name: "Sign out" }),
    ).toBeInTheDocument();
  });
});
