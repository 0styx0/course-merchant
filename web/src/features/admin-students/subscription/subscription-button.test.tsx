import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { adminCustomers } from "@/mocks/fixtures/admin-students";

import { SubscriptionButton } from "./subscription-button";
import {
  resubscribeToBulkEmailAction,
  unsubscribeFromBulkEmailAction,
} from "./bulk-email-subscription.action";

vi.mock("./bulk-email-subscription.action", () => ({
  unsubscribeFromBulkEmailAction: vi.fn(),
  resubscribeToBulkEmailAction: vi.fn(),
}));

const unsubscribeAction = vi.mocked(unsubscribeFromBulkEmailAction);
const resubscribeAction = vi.mocked(resubscribeToBulkEmailAction);

function customerNamed(name: string) {
  const customer = adminCustomers.find((candidate) => candidate.name === name);
  if (customer === undefined) throw new Error(`No fixture student ${name}`);
  return customer;
}

const sam = customerNamed("Sam Ortiz");
const dana = customerNamed("Dana Cohen");

// Words found nowhere in the app, so only a pass-through can show them.
const apiProblem = {
  title: "Refusal seen only in this test",
  detail: "Detail seen only in this test.",
  code: "CUSTOMER_NOT_FOUND",
};

// React holds every transition until all running actions settle, so a call
// left hanging would stall the next test.
const finishHangingCalls: (() => void)[] = [];

function mockHangingCall(action: typeof unsubscribeAction) {
  action.mockReturnValue(
    new Promise((resolve) =>
      finishHangingCalls.push(() =>
        resolve({ state: "failure", error: apiProblem }),
      ),
    ),
  );
}

beforeEach(() => {
  vi.resetAllMocks();
});

afterEach(async () => {
  await act(async () =>
    finishHangingCalls.splice(0).forEach((finish) => finish()),
  );
});

describe("SubscriptionButton", () => {
  it("reads Unsubscribe, named for the student, for a subscribed student", () => {
    render(<SubscriptionButton student={sam} />);

    expect(
      screen.getByRole("button", { name: "Unsubscribe Sam Ortiz" }),
    ).toHaveTextContent("Unsubscribe");
  });

  it("reads Resubscribe, named for the student, for an unsubscribed student", () => {
    render(<SubscriptionButton student={dana} />);

    expect(
      screen.getByRole("button", { name: "Resubscribe Dana Cohen" }),
    ).toHaveTextContent("Resubscribe");
  });

  it("calls the unsubscribe action with the student's id", async () => {
    const user = userEvent.setup();
    unsubscribeAction.mockResolvedValue({ state: "success", data: null });
    render(<SubscriptionButton student={sam} />);

    await user.click(screen.getByRole("button", { name: /Unsubscribe/ }));

    expect(unsubscribeAction).toHaveBeenCalledExactlyOnceWith(sam.id);
    expect(resubscribeAction).not.toHaveBeenCalled();
  });

  it("calls the resubscribe action with the student's id", async () => {
    const user = userEvent.setup();
    resubscribeAction.mockResolvedValue({ state: "success", data: null });
    render(<SubscriptionButton student={dana} />);

    await user.click(screen.getByRole("button", { name: /Resubscribe/ }));

    expect(resubscribeAction).toHaveBeenCalledExactlyOnceWith(dana.id);
    expect(unsubscribeAction).not.toHaveBeenCalled();
  });

  it("reads Unsubscribing… and disables while the action runs", async () => {
    const user = userEvent.setup();
    mockHangingCall(unsubscribeAction);
    render(<SubscriptionButton student={sam} />);

    await user.click(screen.getByRole("button", { name: /Unsubscribe/ }));

    const button = await screen.findByRole("button", {
      name: "Unsubscribe Sam Ortiz",
    });
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent("Unsubscribing…");
  });

  it("reads Resubscribing… and disables while the action runs", async () => {
    const user = userEvent.setup();
    mockHangingCall(resubscribeAction);
    render(<SubscriptionButton student={dana} />);

    await user.click(screen.getByRole("button", { name: /Resubscribe/ }));

    const button = await screen.findByRole("button", {
      name: "Resubscribe Dana Cohen",
    });
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent("Resubscribing…");
  });

  it("shows the API's title and detail on a refusal and enables the button again", async () => {
    const user = userEvent.setup();
    unsubscribeAction.mockResolvedValue({
      state: "failure",
      error: apiProblem,
    });
    render(<SubscriptionButton student={sam} />);

    await user.click(screen.getByRole("button", { name: /Unsubscribe/ }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(apiProblem.title);
    expect(alert).toHaveTextContent(apiProblem.detail);
    expect(screen.getByRole("button", { name: /Unsubscribe/ })).toBeEnabled();
  });

  it("shows its own words when an unsubscribe call throws", async () => {
    const user = userEvent.setup();
    unsubscribeAction.mockRejectedValue(new Error("network down"));
    render(<SubscriptionButton student={sam} />);

    await user.click(screen.getByRole("button", { name: /Unsubscribe/ }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't unsubscribe the student");
    expect(alert).toHaveTextContent(
      "The request didn't reach the server. Check your connection and try again.",
    );
  });

  it("shows its own words when a resubscribe call throws", async () => {
    const user = userEvent.setup();
    resubscribeAction.mockRejectedValue(new Error("network down"));
    render(<SubscriptionButton student={dana} />);

    await user.click(screen.getByRole("button", { name: /Resubscribe/ }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't resubscribe the student");
    expect(alert).toHaveTextContent(
      "The request didn't reach the server. Check your connection and try again.",
    );
  });

  it("clears the old message when the admin clicks again", async () => {
    const user = userEvent.setup();
    unsubscribeAction.mockResolvedValue({
      state: "failure",
      error: apiProblem,
    });
    render(<SubscriptionButton student={sam} />);
    await user.click(screen.getByRole("button", { name: /Unsubscribe/ }));
    await screen.findByRole("alert");
    mockHangingCall(unsubscribeAction);

    await user.click(screen.getByRole("button", { name: /Unsubscribe/ }));

    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });
});
