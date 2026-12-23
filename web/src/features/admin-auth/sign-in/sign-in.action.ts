"use server";

import { redirect } from "next/navigation";
import { ApiAnswerWithoutProblemError } from "@/lib/api/to-result";
import type { ProblemDetails } from "@/lib/types";
import {
  createAdminSession,
  type CreateAdminSessionResult,
} from "../api/admin-auth.api";
import { saveAdminSessionCookie } from "../session-cookie/admin-session-cookie";

export type SignInFormState =
  | { state: "empty" }
  | { state: "failure"; problem: ProblemDetails; email: string };

// The web app makes up this problem when the API gives no answer to show; the
// API never sends this code. It asks for the password again because the form
// empties it after every try.
const API_UNREACHABLE_PROBLEM: ProblemDetails = {
  title: "Can't reach the server",
  detail: "Type your password again and try in a moment.",
  code: "API_UNREACHABLE",
};

// The web app makes this one up too: the API answered an error status with no
// problem body, so there is no reason to show.
const API_ANSWERED_WITHOUT_REASON_PROBLEM: ProblemDetails = {
  title: "The server had a problem",
  detail:
    "It answered without saying what went wrong. Type your password again and try in a moment.",
  code: "API_ANSWERED_WITHOUT_REASON",
};

/** A missing field or an uploaded file reads as "", so the API answers 400. */
function readTextField(formData: FormData, name: string): string {
  const field = formData.get(name);
  return typeof field === "string" ? field : "";
}

function readSignInCredentials(formData: FormData) {
  return {
    email: readTextField(formData, "email"),
    password: readTextField(formData, "password"),
  };
}

function problemForThrownError(error: unknown): ProblemDetails {
  return error instanceof ApiAnswerWithoutProblemError
    ? API_ANSWERED_WITHOUT_REASON_PROBLEM
    : API_UNREACHABLE_PROBLEM;
}

/**
 * A thrown error becomes a failure, so the form keeps the typed email. An
 * answer without a problem body gets the server-problem words; a network error
 * or a timeout gets the unreachable words.
 */
async function createAdminSessionCatchingThrows(
  email: string,
  password: string,
): Promise<CreateAdminSessionResult> {
  try {
    return await createAdminSession(email, password);
  } catch (error) {
    console.error(error);
    return { state: "failure", error: problemForThrownError(error) };
  }
}

/**
 * Signs the admin in: keeps the API's token in the login cookie and sends the
 * admin to New course. `useActionState` supplies the previous state, which the
 * action ignores. The returned state never holds the token or the password.
 */
export async function signInAction(
  _previousState: SignInFormState,
  formData: FormData,
): Promise<SignInFormState> {
  const { email, password } = readSignInCredentials(formData);
  const result = await createAdminSessionCatchingThrows(email, password);

  if (result.state === "failure") {
    return { state: "failure", problem: result.error, email };
  }
  await saveAdminSessionCookie(result.data);
  redirect("/admin/courses/new");
}
