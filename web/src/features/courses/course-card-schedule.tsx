import type { Course } from "@/lib/types";
import { formatDateTime } from "@/lib/utils/formatters";

type CourseCardScheduleProps = {
  schedule: Course["schedule"];
};

/** Start and end times in the course's own time zone, and the zone's name. */
export function CourseCardSchedule({ schedule }: CourseCardScheduleProps) {
  return (
    <div>
      <p>
        <time dateTime={schedule.startTime}>
          {formatDateTime(Date.parse(schedule.startTime), schedule.timeZone)}
        </time>
        {" – "}
        <time dateTime={schedule.endTime}>
          {formatDateTime(Date.parse(schedule.endTime), schedule.timeZone)}
        </time>
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{schedule.timeZone}</p>
    </div>
  );
}
