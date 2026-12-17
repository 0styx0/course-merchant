"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useServerActionRun } from "@/lib/actions/use-server-action-run";
import type { AdminCourse } from "@/lib/types";

import { UnenrollDialog } from "./unenroll-dialog";
import { unenrollStudentAction } from "./unenroll-student.action";

type Enrollment = AdminCourse["enrollments"][number];

// Shown when the call never got an answer, so there are no API words to show.
const unenrollThrewProblem = {
  title: "Couldn't un-enroll the student",
  detail:
    "Something went wrong while un-enrolling. Check your connection and try again.",
};

type UnenrollButtonProps = {
  courseId: string;
  enrollment: Enrollment;
};

/**
 * The Un-enroll button and its confirm dialog. An un-enrolled student has no
 * button, so the table and the cards share that rule.
 */
export function UnenrollButton({ courseId, enrollment }: UnenrollButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const unenroll = useServerActionRun(unenrollThrewProblem);
  if (enrollment.revokedAt !== null) return null;

  function openDialog() {
    unenroll.clearProblem();
    setIsOpen(true);
  }
  const studentName = enrollment.customer.name;
  return (
    <>
      <Button
        variant="outline"
        className="w-full md:w-auto"
        aria-label={`Un-enroll ${studentName}`}
        onClick={openDialog}
      >
        Un-enroll
      </Button>
      <UnenrollDialog
        studentName={studentName}
        isPaid={enrollment.payment !== null}
        isOpen={isOpen}
        isPending={unenroll.isPending}
        problem={unenroll.problem}
        onKeepStudent={() => setIsOpen(false)}
        onConfirm={() =>
          unenroll.runServerAction(
            () => unenrollStudentAction(courseId, enrollment.customer.id),
            () => setIsOpen(false),
          )
        }
      />
    </>
  );
}
