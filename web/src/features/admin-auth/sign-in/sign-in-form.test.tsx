import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { signInAction, type SignInFormState } from "./sign-in.action";
import { SignInForm } from "./sign-in-form";

vi.mock("./sign-in.action", () => ({
  signInAction: vi.fn(),
}));

const signIn = vi.mocked(signInAction);

const TYPED_EMAIL = "ada@example.com";
// Differs from the typed email, so the form must show the one the state holds.
const KEPT_EMAIL = "kept@example.com";
const TYPED_PASSWORD = "correct horse";

function makeRefusal(problem: {
  title: string;
  detail: string;
  code: string;
}): SignInFormState {
  return { state: "failure", problem, email: KEPT_EMAIL };
}

const refusals = [
  makeRefusal({
    title: "Invalid credentials",
    detail: "The email or password is wrong.",
    code: "INVALID_CREDENTIALS",
  }),
  makeRefusal({
    title: "Too many attempts",
    detail: "Try again in 15 minutes.",
    code: "TOO_MANY_ATTEMPTS",
  }),
  makeRefusal({
    title: "Validation failed",
    detail: "The request contains 1 invalid field.",
    code: "VALIDATION_FAILED",
  }),
  makeRefusal({
    title: "Can't reach the server",
    detail: "Type your password again and try in a moment.",
    code: "API_UNREACHABLE",
  }),
  makeRefusal({
    title: "The server had a problem",
    detail:
      "It answered without saying what went wrong. Type your password again and try in a moment.",
    code: "API_ANSWERED_WITHOUT_REASON",
  }),
];

async function submitTypedCredentials(
  user: ReturnType<typeof userEvent.setup>,
) {
  await user.type(screen.getByLabelText("Email"), TYPED_EMAIL);
  await user.type(screen.getByLabelText("Password"), TYPED_PASSWORD);
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

/**
 * An action that stays pending until the test finishes it. React runs async
 * actions one after another across roots, so a pending one that never ends
 * would block every later test.
 */
function holdActionUntilReleased() {
  let release: () => void = () => {};
  signIn.mockReturnValue(
    new Promise((resolve) => {
      release = () => resolve(refusals[0]);
    }),
  );
  return () => act(async () => release());
}

describe("SignInForm", () => {
  it("shows labelled Email and Password boxes and the Sign in → button", () => {
    render(<SignInForm />);

    expect(screen.getByLabelText("Email")).toHaveAttribute("type", "email");
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "type",
      "password",
    );
    // The arrow is hidden from screen readers, so the accessible name omits it.
    expect(screen.getByRole("button", { name: "Sign in" })).toHaveTextContent(
      "Sign in →",
    );
  });

  it("asks the browser to fill the username and the current password", () => {
    render(<SignInForm />);

    expect(screen.getByLabelText("Email")).toHaveAttribute(
      "autocomplete",
      "username",
    );
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "autocomplete",
      "current-password",
    );
  });

  it("turns the browser's own checks off", () => {
    const { container } = render(<SignInForm />);

    expect(container.querySelector("form")).toHaveAttribute("novalidate");
  });

  it("hides the arrow from screen readers", () => {
    render(<SignInForm />);

    expect(screen.getByText("→")).toHaveAttribute("aria-hidden", "true");
  });

  it("sends the typed email and password to the action", async () => {
    signIn.mockResolvedValue(refusals[0]);
    const user = userEvent.setup();
    render(<SignInForm />);

    await submitTypedCredentials(user);

    await screen.findByRole("alert");
    expect(signIn).toHaveBeenCalledOnce();
    const sentForm = signIn.mock.calls[0][1];
    expect(sentForm.get("email")).toBe(TYPED_EMAIL);
    expect(sentForm.get("password")).toBe(TYPED_PASSWORD);
  });

  it.each(refusals)(
    "shows the $problem.code refusal's title and detail above the fields",
    async (refusal) => {
      if (refusal.state !== "failure") throw new Error("test setup");
      signIn.mockResolvedValue(refusal);
      const user = userEvent.setup();
      render(<SignInForm />);

      await submitTypedCredentials(user);

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent(refusal.problem.title);
      expect(alert).toHaveTextContent(refusal.problem.detail);
      expect(
        alert.compareDocumentPosition(screen.getByLabelText("Email")),
      ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    },
  );

  it("shows the API's words for a wrong password", async () => {
    signIn.mockResolvedValue(refusals[0]);
    const user = userEvent.setup();
    render(<SignInForm />);

    await submitTypedCredentials(user);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Invalid credentials");
    expect(alert).toHaveTextContent("The email or password is wrong.");
  });

  it("keeps the email and empties the password after a refusal", async () => {
    signIn.mockResolvedValue(refusals[0]);
    const user = userEvent.setup();
    render(<SignInForm />);

    await submitTypedCredentials(user);

    await screen.findByRole("alert");
    expect(screen.getByLabelText("Email")).toHaveValue(KEPT_EMAIL);
    expect(screen.getByLabelText("Password")).toHaveValue("");
  });

  it("shows Signing in… with aria-busy and read-only fields while the action waits", async () => {
    const finishAction = holdActionUntilReleased();
    const user = userEvent.setup();
    render(<SignInForm />);

    await submitTypedCredentials(user);

    const button = await screen.findByRole("button", { name: "Signing in…" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(screen.getByLabelText("Email")).toHaveAttribute("readonly");
    expect(screen.getByLabelText("Password")).toHaveAttribute("readonly");
    await finishAction();
  });

  it("calls the action once when the button is pressed twice", async () => {
    const finishAction = holdActionUntilReleased();
    const user = userEvent.setup();
    render(<SignInForm />);
    await submitTypedCredentials(user);

    await user.click(
      await screen.findByRole("button", { name: "Signing in…" }),
    );
    await user.click(screen.getByRole("button", { name: "Signing in…" }));

    // React queues a second submit behind the first, so it would run now.
    await finishAction();
    expect(signIn).toHaveBeenCalledOnce();
  });

  it("returns the button to Sign in → once the action settles", async () => {
    const finishAction = holdActionUntilReleased();
    const user = userEvent.setup();
    render(<SignInForm />);
    await submitTypedCredentials(user);
    await screen.findByRole("button", { name: "Signing in…" });

    await finishAction();

    expect(
      await screen.findByRole("button", { name: "Sign in" }),
    ).toHaveAttribute("aria-busy", "false");
  });
});
