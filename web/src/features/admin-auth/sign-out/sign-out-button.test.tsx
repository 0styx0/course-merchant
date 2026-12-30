import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { signOutAction } from "./sign-out.action";
import { SignOutButton } from "./sign-out-button";

vi.mock("./sign-out.action", () => ({
  signOutAction: vi.fn(),
}));

const signOut = vi.mocked(signOutAction);

/**
 * An action that stays pending until the test finishes it. React runs async
 * actions one after another across roots, so a pending one that never ends
 * would block every later test.
 */
function holdActionUntilReleased() {
  let release: () => void = () => {};
  signOut.mockReturnValue(
    new Promise<void>((resolve) => {
      release = () => resolve();
    }),
  );
  return () => act(async () => release());
}

describe("SignOutButton", () => {
  it("reads Sign out", () => {
    render(<SignOutButton />);

    expect(screen.getByRole("button", { name: "Sign out" })).toBeVisible();
  });

  it("calls the sign-out action when pressed", async () => {
    signOut.mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<SignOutButton />);
    expect(screen.getByRole("button", { name: "Sign out" })).toBeVisible();
    expect(signOut).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    expect(signOut).toHaveBeenCalledOnce();
  });

  it("shows Signing out… with aria-busy and stays enabled while the action waits", async () => {
    const finishAction = holdActionUntilReleased();
    const user = userEvent.setup();
    render(<SignOutButton />);

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    const button = await screen.findByRole("button", { name: "Signing out…" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toBeEnabled();
    await finishAction();
  });

  it("makes the button at least 44px tall", () => {
    render(<SignOutButton />);

    expect(screen.getByRole("button", { name: "Sign out" })).toHaveClass(
      "min-h-11",
    );
  });

  it("sends no field with the form, so no token reaches the browser", () => {
    render(<SignOutButton />);

    const form = screen
      .getByRole("button", { name: "Sign out" })
      .closest("form");
    expect(form?.elements).toHaveLength(1);
  });
});
