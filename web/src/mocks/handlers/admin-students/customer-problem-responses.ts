import type { components } from "@/lib/api/generated";
import { problemResponse } from "../../problem-response";

type ProblemDetails = components["schemas"]["ProblemDetails"];

/** The 404 that unsubscribe and resubscribe answer for an unknown customer. */
export function customerNotFoundResponse(customerId: string) {
  const body = {
    title: "Customer not found",
    detail: `No customer exists with ID ${customerId}.`,
    code: "CUSTOMER_NOT_FOUND",
  } satisfies ProblemDetails;

  return problemResponse(404, body);
}

/** The 500 that unsubscribe and resubscribe answer in the `error` scenario. */
export function customerUpdateErrorResponse() {
  const body = {
    title: "Internal server error",
    detail:
      "We couldn't update this student right now. Please try again later.",
    code: "INTERNAL_SERVER_ERROR",
  } satisfies ProblemDetails;

  return problemResponse(500, body);
}
