import { refresh } from "next/cache";

import type { ProblemDetails, Result } from "@/lib/types";

/**
 * Turns the API's answer into the action's answer. After an API success it
 * refreshes the page; an API failure passes through untouched.
 */
export function actionResultAfterRefresh(
  apiResult: Result<unknown, ProblemDetails>,
): Result<null, ProblemDetails> {
  if (apiResult.state === "failure") {
    return { state: "failure", error: apiResult.error };
  }
  // The reply carries the reloaded page, so the row shows the change as soon
  // as the browser gets the result.
  refresh();
  return { state: "success", data: null };
}
