"use server";

import { actionResultAfterRefresh } from "@/lib/actions/action-result-after-refresh";
import { isUuid } from "@/lib/ids/is-uuid";
import type { ProblemDetails, Result } from "@/lib/types";

import {
  resubscribeCustomerToBulkEmail,
  unsubscribeCustomerFromBulkEmail,
} from "../api/admin-students.api";

export type BulkEmailSubscriptionResult = Result<null, ProblemDetails>;

const invalidIdFailure: BulkEmailSubscriptionResult = {
  state: "failure",
  error: {
    title: "Validation failed",
    detail: "The student id is not valid.",
    code: "VALIDATION_FAILED",
  },
};

/**
 * Stops the shop's bulk email to the student, then refreshes the page so the
 * student moves to the Unsubscribed list.
 */
export async function unsubscribeFromBulkEmailAction(
  customerId: string,
): Promise<BulkEmailSubscriptionResult> {
  // Anyone can call a Server Action with anything, so check again here.
  if (!isUuid(customerId)) return invalidIdFailure;
  return actionResultAfterRefresh(
    await unsubscribeCustomerFromBulkEmail(customerId),
  );
}

/**
 * Starts the shop's bulk email to the student again, then refreshes the page
 * so the student returns to the main list.
 */
export async function resubscribeToBulkEmailAction(
  customerId: string,
): Promise<BulkEmailSubscriptionResult> {
  // Anyone can call a Server Action with anything, so check again here.
  if (!isUuid(customerId)) return invalidIdFailure;
  return actionResultAfterRefresh(
    await resubscribeCustomerToBulkEmail(customerId),
  );
}
