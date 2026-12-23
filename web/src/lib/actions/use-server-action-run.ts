"use client";

import { useState, useTransition } from "react";

import type { ProblemDetails, Result } from "@/lib/types";

import { isNextNavigationThrow } from "./is-next-navigation-throw";

export type ShownProblem = Pick<ProblemDetails, "title" | "detail">;

/**
 * How a run ended: the action succeeded, Next is navigating away (the action
 * redirected), or there is a problem to show.
 */
type ActionRunOutcome =
  | { kind: "succeeded" }
  | { kind: "navigating" }
  | { kind: "problem"; problem: ShownProblem };

/** The outcome of a call that threw: Next's own navigation, or the fixed words. */
function outcomeOfThrow(
  error: unknown,
  threwProblem: ShownProblem,
): ActionRunOutcome {
  if (isNextNavigationThrow(error)) return { kind: "navigating" };
  return { kind: "problem", problem: threwProblem };
}

/** Runs the action and returns how it ended; an API refusal is its problem. */
async function outcomeOfRunningAction(
  action: () => Promise<Result<unknown, ProblemDetails>>,
  threwProblem: ShownProblem,
): Promise<ActionRunOutcome> {
  try {
    const result = await action();
    if (result.state === "failure") {
      return { kind: "problem", problem: result.error };
    }
    return { kind: "succeeded" };
  } catch (error) {
    return outcomeOfThrow(error, threwProblem);
  }
}

/**
 * Runs a server action as a transition, so `isPending` stays true until the
 * page the action re-rendered has arrived and the screen shows the change.
 * `threwProblem` is the fixed words shown when the call never got an answer,
 * so there are no API words to show.
 */
export function useServerActionRun(threwProblem: ShownProblem) {
  const [isPending, startTransition] = useTransition();
  const [problem, setProblem] = useState<ShownProblem | null>(null);

  /**
   * Calls `onSuccess` or shows the problem. When Next is navigating, the
   * router shows the next page, so the run shows nothing.
   */
  function showRunOutcome(outcome: ActionRunOutcome, onSuccess: () => void) {
    if (outcome.kind === "succeeded") onSuccess();
    if (outcome.kind === "problem") setProblem(outcome.problem);
  }

  /**
   * Runs `action`; calls `onSuccess` (for example, closing a dialog) only when
   * it succeeds. Leave it out when the refreshed page shows the change alone.
   */
  function runServerAction(
    action: () => Promise<Result<unknown, ProblemDetails>>,
    onSuccess: () => void = () => {},
  ) {
    setProblem(null);
    startTransition(async () => {
      const outcome = await outcomeOfRunningAction(action, threwProblem);
      // React drops the outer transition at the await, so without a second
      // one the dialog would close or show the problem before the refreshed
      // page arrives (React's useTransition docs).
      startTransition(() => showRunOutcome(outcome, onSuccess));
    });
  }

  return {
    isPending,
    problem,
    runServerAction,
    clearProblem: () => setProblem(null),
  };
}
