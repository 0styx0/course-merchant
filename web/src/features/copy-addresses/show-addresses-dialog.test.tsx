import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ShowAddressesDialog } from "./show-addresses-dialog";

const threeAddresses = [
  "dana@example.com",
  "omar@example.com",
  "noa@example.com",
];
const copiedText = "dana@example.com, omar@example.com, noa@example.com";

function showAddressesButton() {
  return screen.getByRole("button", { name: "Show addresses" });
}

async function openDialog(addresses: string[]) {
  const user = userEvent.setup();
  render(<ShowAddressesDialog emails={addresses} />);
  await user.click(showAddressesButton());
  await screen.findByRole("dialog");
  return user;
}

/** The footer's Close button; the × outside the footer shares its accessible name. */
function footerCloseButton() {
  const footer = screen
    .getByRole("dialog")
    .querySelector<HTMLElement>('[data-slot="dialog-footer"]');
  return within(footer as HTMLElement).getByRole("button", { name: "Close" });
}

function cornerCloseButton() {
  const footerButton = footerCloseButton();
  const [cornerButton] = screen
    .getAllByRole("button", { name: "Close" })
    .filter((button) => button !== footerButton);
  return cornerButton;
}

function addressesBox() {
  return screen.getByRole<HTMLTextAreaElement>("textbox");
}

describe("ShowAddressesDialog", () => {
  it("titles the popup with the address count", async () => {
    await openDialog(threeAddresses);

    expect(
      screen.getByRole("dialog", { name: "Addresses to copy (3)" }),
    ).toBeInTheDocument();
  });

  it("holds the same text the Copy button puts on the clipboard, read-only", async () => {
    await openDialog(threeAddresses);

    expect(addressesBox()).toHaveValue(copiedText);
    expect(addressesBox()).toHaveAttribute("readonly");
  });

  it("focuses the box with all its text selected when it opens", async () => {
    await openDialog(threeAddresses);

    expect(addressesBox()).toHaveFocus();
    expect(addressesBox().selectionStart).toBe(0);
    expect(addressesBox().selectionEnd).toBe(copiedText.length);
  });

  it("tells the admin to paste into Bcc, not To", async () => {
    await openDialog(threeAddresses);

    expect(
      screen.getByText("Copy them, then paste into Bcc, not To."),
    ).toBeInTheDocument();
  });

  it("tells the admin to paste it into Bcc for exactly one address", async () => {
    await openDialog(["dana@example.com"]);

    expect(
      screen.getByText("Copy it, then paste into Bcc, not To."),
    ).toBeInTheDocument();
  });

  it.each([
    [
      "the Close button",
      (user: ReturnType<typeof userEvent.setup>) =>
        user.click(footerCloseButton()),
    ],
    [
      "the × button",
      (user: ReturnType<typeof userEvent.setup>) =>
        user.click(cornerCloseButton()),
    ],
    [
      "Escape",
      (user: ReturnType<typeof userEvent.setup>) => user.keyboard("{Escape}"),
    ],
  ])(
    "shuts on %s and returns focus to Show addresses",
    async (_closer, close) => {
      const user = await openDialog(threeAddresses);

      await close(user);

      await expect.poll(() => screen.queryByRole("dialog")).toBeNull();
      expect(showAddressesButton()).toHaveFocus();
    },
  );

  it("disables Show addresses when there are no addresses", () => {
    render(<ShowAddressesDialog emails={[]} />);

    expect(showAddressesButton()).toBeDisabled();
  });
});
