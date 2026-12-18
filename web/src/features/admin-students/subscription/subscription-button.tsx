"use client";

import { Button } from "@/components/ui/button";
import { ProblemAlert } from "@/components/problem-alert";
import { hasUnsubscribed } from "@/features/admin-students/lists/customer-groups";
import { useServerActionRun } from "@/lib/actions/use-server-action-run";
import type { AdminCustomer } from "@/lib/types";

import {
  resubscribeToBulkEmailAction,
  unsubscribeFromBulkEmailAction,
} from "./bulk-email-subscription.action";

// Shown when the call never got an answer, so there are no API words to show.
const threwDetail =
  "The request didn't reach the server. Check your connection and try again.";

const unsubscribeWords = {
  label: "Unsubscribe",
  pendingLabel: "Unsubscribing…",
  threwProblem: {
    title: "Couldn't unsubscribe the student",
    detail: threwDetail,
  },
  action: unsubscribeFromBulkEmailAction,
};

const resubscribeWords = {
  label: "Resubscribe",
  pendingLabel: "Resubscribing…",
  threwProblem: {
    title: "Couldn't resubscribe the student",
    detail: threwDetail,
  },
  action: resubscribeToBulkEmailAction,
};

function directionFor(student: AdminCustomer) {
  return hasUnsubscribed(student) ? resubscribeWords : unsubscribeWords;
}

type SubscriptionButtonProps = {
  student: AdminCustomer;
};

/**
 * One click stops (or restarts) bulk email to the student. A refusal or a
 * failed call shows an error box under the whole row, so it renders inside
 * the row's grid (see `StudentRows`).
 */
export function SubscriptionButton({ student }: SubscriptionButtonProps) {
  const direction = directionFor(student);
  const subscriptionRun = useServerActionRun(direction.threwProblem);

  function runChange() {
    subscriptionRun.runServerAction(() => direction.action(student.id));
  }
  return (
    <>
      <Button
        variant="outline"
        className="w-full md:w-auto"
        aria-label={`${direction.label} ${student.name}`}
        disabled={subscriptionRun.isPending}
        onClick={runChange}
      >
        {subscriptionRun.isPending ? direction.pendingLabel : direction.label}
      </Button>
      {subscriptionRun.problem !== null && (
        <div className="md:col-span-2">
          <ProblemAlert problem={subscriptionRun.problem} />
        </div>
      )}
    </>
  );
}
