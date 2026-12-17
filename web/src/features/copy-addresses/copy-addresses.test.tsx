import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CopyAddresses } from "./copy-addresses";

const fourAddresses = [
  "dana@example.com",
  "omar@example.com",
  "noa@example.com",
  "sam@example.com",
];

const refusedCopyWords =
  "Couldn't copy the addresses. Your browser blocked the clipboard; click again, or use Show addresses to copy them by hand.";

const buttonLabel = "Copy test addresses";
const copiedNote = "Copied the test addresses.";
const noneToCopyNote = "Nothing to copy in the test.";

function copyButton() {
  return screen.getByRole("button", { name: buttonLabel });
}

function renderCopyAddresses(addresses: string[]) {
  return render(
    <CopyAddresses
      emails={addresses}
      buttonLabel={buttonLabel}
      copiedNote={copiedNote}
      noneToCopyNote={noneToCopyNote}
    />,
  );
}

async function clickCopy(addresses: string[]) {
  const user = userEvent.setup();
  renderCopyAddresses(addresses);
  await user.click(copyButton());
  return user;
}

describe("CopyAddresses", () => {
  it("copies the addresses joined by commas", async () => {
    await clickCopy(fourAddresses);

    await expect(navigator.clipboard.readText()).resolves.toBe(
      "dana@example.com, omar@example.com, noa@example.com, sam@example.com",
    );
  });

  it("labels the button with the words it is given", () => {
    renderCopyAddresses(fourAddresses);

    expect(copyButton()).toBeInTheDocument();
  });

  it("offers Show addresses beside the Copy button", () => {
    renderCopyAddresses(fourAddresses);

    expect(
      screen.getByRole("button", { name: "Show addresses" }),
    ).toBeInTheDocument();
  });

  it("says the given note, then to paste them into Bcc, for several addresses", async () => {
    await clickCopy(fourAddresses);

    expect(await screen.findByRole("status")).toHaveTextContent(
      `${copiedNote} Paste them into Bcc, not To.`,
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("says to paste it into Bcc for exactly one address", async () => {
    await clickCopy(["dana@example.com"]);

    expect(await screen.findByRole("status")).toHaveTextContent(
      `${copiedNote} Paste it into Bcc, not To.`,
    );
  });

  it("disables itself and says the given none-to-copy note when there are no addresses", () => {
    renderCopyAddresses([]);

    expect(screen.getByRole("status")).toHaveTextContent(noneToCopyNote);
    expect(copyButton()).toBeDisabled();
  });

  it("shows an alert saying why when the browser refuses the copy", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
      new DOMException("Write permission denied.", "NotAllowedError"),
    );
    renderCopyAddresses(fourAddresses);

    await user.click(copyButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      refusedCopyWords,
    );
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows the same alert when the browser has no clipboard", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator, "clipboard", "get").mockReturnValue(undefined!);
    renderCopyAddresses(fourAddresses);

    await user.click(copyButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      refusedCopyWords,
    );
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("swaps the alert for the Copied note when a later click works", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(
      new DOMException("Write permission denied.", "NotAllowedError"),
    );
    renderCopyAddresses(fourAddresses);
    await user.click(copyButton());
    await screen.findByRole("alert");

    await user.click(copyButton());

    expect(await screen.findByRole("status")).toHaveTextContent(
      `${copiedNote} Paste them into Bcc, not To.`,
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
