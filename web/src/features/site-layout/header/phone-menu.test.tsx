import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { PhoneMenu } from "./phone-menu";

const destinations = [{ href: "/", label: "Courses" }];

function menuButton() {
  return screen.getByRole("button", { name: "Menu" });
}

function findMenuSheet() {
  return screen.findByRole("dialog", { name: "Menu" });
}

async function openMenuSheet(trailingAction?: ReactNode) {
  const user = userEvent.setup();
  render(
    <PhoneMenu destinations={destinations} trailingAction={trailingAction} />,
  );
  await user.click(menuButton());
  const sheet = await findMenuSheet();
  return { user, sheet };
}

function expectMenuSheetClosed() {
  return waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}

function expectFocusInside(sheet: HTMLElement) {
  return waitFor(() =>
    expect(sheet.contains(document.activeElement)).toBe(true),
  );
}

describe("PhoneMenu", () => {
  it("starts closed, showing only the Menu button", () => {
    render(<PhoneMenu destinations={destinations} />);

    expect(menuButton()).toBeVisible();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows a Menu button at least 44px tall and wide", () => {
    render(<PhoneMenu destinations={destinations} />);

    expect(menuButton()).toHaveClass("size-11");
  });

  it("opens a sheet with Courses in a 48px row and moves focus inside", async () => {
    const { sheet } = await openMenuSheet();

    const coursesLink = within(sheet).getByRole("link", { name: "Courses" });
    expect(coursesLink).toHaveClass("min-h-12");
    await expectFocusInside(sheet);
  });

  it("shows the sheet on the page's cream background, not the white popover surface", async () => {
    const { sheet } = await openMenuSheet();

    expect(sheet).toHaveClass("bg-background");
    expect(sheet).not.toHaveClass("bg-popover");
  });

  it("moves Tab and Shift+Tab between the sheet's Courses link and Close button", async () => {
    const { user, sheet } = await openMenuSheet();
    const coursesLink = within(sheet).getByRole("link", { name: "Courses" });
    const closeButton = within(sheet).getByRole("button", { name: "Close" });
    await expectFocusInside(sheet);

    await user.keyboard("{Tab}");
    expect(closeButton).toHaveFocus();
    await user.keyboard("{Shift>}{Tab}{/Shift}");
    expect(coursesLink).toHaveFocus();
  });

  it("closes on Escape and returns focus to Menu", async () => {
    const { user } = await openMenuSheet();

    await user.keyboard("{Escape}");

    await expectMenuSheetClosed();
    expect(menuButton()).toHaveFocus();
  });

  it("closes from the close button and returns focus to Menu", async () => {
    const { user, sheet } = await openMenuSheet();

    await user.click(within(sheet).getByRole("button", { name: "Close" }));

    await expectMenuSheetClosed();
    expect(menuButton()).toHaveFocus();
  });

  it("closes when the visitor taps Courses, a link to the home page", async () => {
    const { user, sheet } = await openMenuSheet();
    const coursesLink = within(sheet).getByRole("link", { name: "Courses" });

    expect(coursesLink).toHaveAttribute("href", "/");
    await user.click(coursesLink);

    await expectMenuSheetClosed();
    expect(menuButton()).toHaveFocus();
  });

  it("draws the trailing action after the links in a 48px row", async () => {
    const { sheet } = await openMenuSheet(
      <button type="button">Stand-in trailing action</button>,
    );

    const trailingActionButton = within(sheet).getByRole("button", {
      name: "Stand-in trailing action",
    });
    expect(trailingActionButton.parentElement).toHaveClass(
      "min-h-12",
      "items-center",
    );
    expect(
      within(sheet)
        .getByRole("link", { name: "Courses" })
        .compareDocumentPosition(trailingActionButton),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("draws no trailing action row when it gets none", async () => {
    const { sheet } = await openMenuSheet();

    const phoneNav = within(sheet).getByRole("navigation", { name: "Phone" });
    expect(
      within(phoneNav).getByRole("link", { name: "Courses" }),
    ).toBeVisible();
    expect(within(phoneNav).queryByRole("button")).toBeNull();
  });
});
