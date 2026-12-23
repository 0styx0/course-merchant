import type { ProblemDetails, Result } from "../types";

export type ApiAnswer<T> = {
  data?: T;
  error?: unknown;
  response: Response;
};

function isProblemDetails(value: unknown): value is ProblemDetails {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const { title, detail, code } = value as Record<string, unknown>;
  return (
    typeof title === "string" &&
    typeof detail === "string" &&
    typeof code === "string"
  );
}

/** An error status whose body is not a problem body, so a caller can tell it from a network error. */
export class ApiAnswerWithoutProblemError extends Error {
  constructor(status: number, pathname: string) {
    super(`API answered ${status} without a problem body (${pathname})`);
    this.name = "ApiAnswerWithoutProblemError";
  }
}

/**
 * Turns an openapi-fetch answer into a `Result`. A 2xx is a success (`data`
 * is undefined for a 204). An error status is a failure only when the body is
 * a problem body; anything else is unexpected and throws.
 */
export function toResult<T>({
  data,
  error,
  response,
}: ApiAnswer<T>): Result<T, ProblemDetails> {
  if (response.ok) {
    return { state: "success", data: data as T };
  }

  if (isProblemDetails(error)) {
    return { state: "failure", error };
  }

  const { pathname } = new URL(response.url);
  throw new ApiAnswerWithoutProblemError(response.status, pathname);
}
