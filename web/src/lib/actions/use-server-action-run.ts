"use client";

import { useState, useTransition } from "react";

import type { ProblemDetails, Result } from "@/lib/types";

export type ShownProblem = Pick<ProblemDetails, "title" | "detail">;

/** Runs the action and returns its API refusal, the fixed words when the call threw, or null on success. */
async function problemFromRunningAction(
  action: () => Promise<Result<unknown, ProblemDetails>>,
  threwProblem: ShownProblem,
) {
  try {
    const result = await action();
    return result.state === "failure" ? result.error : null;
  } catch {
    return threwProblem;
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
   * Runs `action`; calls `onSuccess` (for example, closing a dialog) only when
   * it succeeds. Leave it out when the refreshed page shows the change alone.
   */
  function runServerAction(
    action: () => Promise<Result<unknown, ProblemDetails>>,
    onSuccess: () => void = () => {},
  ) {
    setProblem(null);
    startTransition(async () => {
      const problemToShow = await problemFromRunningAction(
        action,
        threwProblem,
      );
      // React drops the outer transition at the await, so without a second
      // one the dialog would close or show the problem before the refreshed
      // page arrives (React's useTransition docs).
      startTransition(() =>
        problemToShow === null ? onSuccess() : setProblem(problemToShow),
      );
    });
  }

  return {
    isPending,
    problem,
    runServerAction,
    clearProblem: () => setProblem(null),
  };
}
