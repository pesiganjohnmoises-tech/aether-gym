import { formatTime, type ScheduleDay } from "./content.ts";

export type WeekDay = {
  day: string;
  hours: string;
  open: boolean;
};

const WEEK_ORDER = [
  { day: "Monday", index: 1 },
  { day: "Tuesday", index: 2 },
  { day: "Wednesday", index: 3 },
  { day: "Thursday", index: 4 },
  { day: "Friday", index: 5 },
  { day: "Saturday", index: 6 },
  { day: "Sunday", index: 0 },
];

/** Monday → Sunday opening hours for the v2 week rail. */
export function weekDays(schedule: ScheduleDay[]): WeekDay[] {
  return WEEK_ORDER.map(({ day, index }) => {
    const entry = schedule[index];
    if (!entry || entry.open === null || entry.close === null) {
      return { day, hours: "Closed", open: false };
    }
    return {
      day,
      hours: `${formatTime(entry.open)} – ${formatTime(entry.close)}`,
      open: true,
    };
  });
}
