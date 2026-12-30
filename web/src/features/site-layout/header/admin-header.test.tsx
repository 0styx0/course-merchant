import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminHeader } from "./admin-header";
import type { NavDestination } from "./phone-menu";

const DESTINATIONS: NavDestination[] = [
  { href: "/admin/courses/new", label: "New course" },
  { href: "/admin/students", label: "Students" },
];

// usePathname returns null outside Next's router, so tests start there.
let currentPathname: string | null = null;

vi.mock("next/navigation", () => ({
  usePathname: () => currentPathname,
}));

function renderHeader(
  destinations: NavDestination[] = DESTINATIONS,
  trailingAction?: ReactNode,
) {
  return render(
    <AdminHeader destinations={destinations} trailingAction={trailingAction} />,
  );
}

const STAND_IN_TRAILING_ACTION = (
  <button type="button">Stand-in trailing action</button>
);

function banner() {
  return screen.getByRole("banner");
}

describe("AdminHeader", () => {
  afterEach(() => {
    currentPathname = null;
  });

  it("shows the site name and Admin as plain text, not a link", () => {
    renderHeader();

    const wordmark = within(banner()).getByText("Embodying Emptiness · Admin");
    expect(wordmark.closest("a")).toBeNull();
    expect(
      within(banner()).queryByRole("link", { name: /Embodying Emptiness/ }),
    ).toBeNull();
  });

  it("draws no links and no Menu button when it has no destinations", () => {
    renderHeader([]);

    expect(
      within(banner()).getByText("Embodying Emptiness · Admin"),
    ).toBeVisible();
    expect(within(banner()).queryByRole("link")).toBeNull();
    expect(within(banner()).queryByRole("button", { name: "Menu" })).toBeNull();
  });

  it("links to New course then Students in the Main nav", () => {
    renderHeader();

    const nav = within(banner()).getByRole("navigation", { name: "Main" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "New course",
      "Students",
    ]);
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/admin/courses/new",
      "/admin/students",
    ]);
  });

  it("gives the wide links and the Menu button opposite md breakpoint classes", () => {
    renderHeader();

    for (const name of ["New course", "Students"]) {
      expect(within(banner()).getByRole("link", { name })).toHaveClass(
        "hidden",
        "md:flex",
      );
    }
    expect(
      within(banner())
        .getByRole("button", { name: "Menu" })
        .closest(".md\\:hidden"),
    ).not.toBeNull();
  });

  it("lists New course and Students in the phone sheet", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(within(banner()).getByRole("button", { name: "Menu" }));

    const sheet = await screen.findByRole("dialog", { name: "Menu" });
    expect(
      within(sheet).getByRole("link", { name: "New course" }),
    ).toHaveAttribute("href", "/admin/courses/new");
    expect(
      within(sheet).getByRole("link", { name: "Students" }),
    ).toHaveAttribute("href", "/admin/students");
  });

  it("scrolls away with the page and stays out of the phone buy bar's lookup", () => {
    renderHeader();

    expect(banner()).toHaveClass("h-14", "md:h-18", "bg-background");
    expect(banner()).not.toHaveClass("sticky");
    expect(banner()).not.toHaveAttribute("data-site-header");
  });

  it("holds no heading, so the page keeps one h1", () => {
    renderHeader();

    expect(banner()).toBeVisible();
    expect(within(banner()).queryByRole("heading")).toBeNull();
  });

  it("makes the header links at least 44px tall", () => {
    renderHeader();

    const links = within(banner()).getAllByRole("link");
    expect(links).toHaveLength(2);
    for (const link of links) {
      expect(link).toHaveClass("min-h-11");
    }
  });

  it("marks only Students as the current page on the Students page", () => {
    currentPathname = "/admin/students";
    renderHeader();

    const studentsLink = within(banner()).getByRole("link", {
      name: "Students",
    });
    expect(studentsLink).toHaveAttribute("aria-current", "page");
    expect(studentsLink).toHaveClass("bg-secondary");
    expect(
      within(banner()).getByRole("link", { name: "New course" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("marks New course as the current page on the New course page", () => {
    currentPathname = "/admin/courses/new";
    renderHeader();

    expect(
      within(banner()).getByRole("link", { name: "New course" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("marks no link on a course's edit page", () => {
    currentPathname = "/admin/courses/abc/edit";
    renderHeader();

    for (const link of within(banner()).getAllByRole("link")) {
      expect(link).not.toHaveAttribute("aria-current");
    }
  });

  it("marks the same link in the phone sheet", async () => {
    currentPathname = "/admin/students";
    const user = userEvent.setup();
    renderHeader();

    await user.click(within(banner()).getByRole("button", { name: "Menu" }));

    const sheet = await screen.findByRole("dialog", { name: "Menu" });
    expect(
      within(sheet).getByRole("link", { name: "Students" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(sheet).getByRole("link", { name: "New course" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("draws the trailing action after Students in the Main nav, in a wrapper hidden below md", () => {
    renderHeader(DESTINATIONS, STAND_IN_TRAILING_ACTION);

    const nav = within(banner()).getByRole("navigation", { name: "Main" });
    const trailingActionButton = within(nav).getByRole("button", {
      name: "Stand-in trailing action",
    });
    expect(trailingActionButton.parentElement).toHaveClass("hidden", "md:flex");
    expect(
      within(nav)
        .getByRole("link", { name: "Students" })
        .compareDocumentPosition(trailingActionButton),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("draws no trailing action wrapper when it gets none", () => {
    renderHeader();

    const nav = within(banner()).getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: "Students" })).toBeVisible();
    expect(
      within(nav)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Menu"]);
  });

  it("draws the trailing action last in the phone sheet, in a 48px row", async () => {
    const user = userEvent.setup();
    renderHeader(DESTINATIONS, STAND_IN_TRAILING_ACTION);

    await user.click(within(banner()).getByRole("button", { name: "Menu" }));

    const sheet = await screen.findByRole("dialog", { name: "Menu" });
    const phoneNav = within(sheet).getByRole("navigation", { name: "Phone" });
    const trailingActionButton = within(phoneNav).getByRole("button", {
      name: "Stand-in trailing action",
    });
    expect(trailingActionButton.parentElement).toHaveClass("min-h-12");
    expect(phoneNav.lastElementChild).toBe(trailingActionButton.parentElement);
  });

  it("shows only the links in the phone sheet when it gets no trailing action", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(within(banner()).getByRole("button", { name: "Menu" }));

    const sheet = await screen.findByRole("dialog", { name: "Menu" });
    const phoneNav = within(sheet).getByRole("navigation", { name: "Phone" });
    expect(phoneNav.children).toHaveLength(DESTINATIONS.length);
  });
});
