import { ChevronRightIcon } from "lucide-react";

import { studentAccess } from "@/features/student-access/student-access";
import type { AdminCustomer } from "@/lib/types";
import { formatAdminDay } from "@/lib/utils/formatters";

type Enrollment = AdminCustomer["enrollments"][number];

function courseCountWords(courseCount: number) {
  return courseCount === 1 ? "1 course" : `${courseCount} courses`;
}

// The day waits for the browser's zone, so the server's HTML and the first
// browser render match.
function enrolledDay(enrolledAt: string, timeZone: string | undefined) {
  return timeZone && formatAdminDay(enrolledAt, timeZone);
}

/** "Suspended" or "Un-enrolled"; nothing for an active enrollment. */
function accessMarkWord(enrollment: Enrollment) {
  const access = studentAccess(enrollment);
  return access.word === "Active" ? undefined : access.word;
}

/**
 * The indented line under a course name: its day, then a grey access mark.
 * Shows nothing when it has neither.
 */
function EnrolledCourseDetail({
  enrollment,
  timeZone,
}: {
  enrollment: Enrollment;
  timeZone: string | undefined;
}) {
  const day = enrolledDay(enrollment.enrolledAt, timeZone);
  const markWord = accessMarkWord(enrollment);
  if (!day && !markWord) return null;
  return (
    <p className="pl-4 whitespace-nowrap">
      {day}
      {day && markWord && " · "}
      {markWord && <span className="text-muted-foreground">{markWord}</span>}
    </p>
  );
}

function EnrolledCourseLine({
  enrollment,
  timeZone,
}: {
  enrollment: Enrollment;
  timeZone: string | undefined;
}) {
  return (
    <li>
      <p className="wrap-anywhere">{enrollment.course.name}</p>
      <EnrolledCourseDetail enrollment={enrollment} timeZone={timeZone} />
    </li>
  );
}

/**
 * The student's course count, which opens to each course's name over its
 * day, in the order given (the API lists them newest first). The browser's own
 * `<details>` gives the keyboard use and the open state.
 */
export function EnrolledCourseList({
  enrollments,
  timeZone,
}: {
  enrollments: Enrollment[];
  timeZone: string | undefined;
}) {
  return (
    <details className="group">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1">
        {courseCountWords(enrollments.length)}
        <ChevronRightIcon
          aria-hidden="true"
          className="size-4 transition-transform group-open:rotate-90"
        />
      </summary>
      <ul className="space-y-1 text-foreground">
        {/* A student enrolls in a course at most once, so its id is unique here. */}
        {enrollments.map((enrollment) => (
          <EnrolledCourseLine
            key={enrollment.course.id}
            enrollment={enrollment}
            timeZone={timeZone}
          />
        ))}
      </ul>
    </details>
  );
}
