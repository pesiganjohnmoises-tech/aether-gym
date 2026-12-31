import test from "node:test";
import assert from "node:assert/strict";
import { weekDays } from "../lib/v2-home.ts";
import { GYM, type ScheduleDay } from "../lib/content.ts";

test("weekDays lists Monday through Sunday with the gym's real hours", () => {
  assert.deepEqual(weekDays(GYM.schedule), [
    { day: "Monday", hours: "5:00 AM – 9:00 PM", open: true },
    { day: "Tuesday", hours: "5:00 AM – 9:00 PM", open: true },
    { day: "Wednesday", hours: "5:00 AM – 9:00 PM", open: true },
    { day: "Thursday", hours: "5:00 AM – 9:00 PM", open: true },
    { day: "Friday", hours: "5:00 AM – 9:00 PM", open: true },
    { day: "Saturday", hours: "6:00 AM – 8:00 PM", open: true },
    { day: "Sunday", hours: "Closed", open: false },
  ]);
});

test("weekDays treats missing or incomplete schedule entries as closed", () => {
  const partial: ScheduleDay[] = [{ open: 420, close: 1260 }, { open: 300, close: null }];

  assert.deepEqual(weekDays(partial), [
    { day: "Monday", hours: "Closed", open: false },
    { day: "Tuesday", hours: "Closed", open: false },
    { day: "Wednesday", hours: "Closed", open: false },
    { day: "Thursday", hours: "Closed", open: false },
    { day: "Friday", hours: "Closed", open: false },
    { day: "Saturday", hours: "Closed", open: false },
    { day: "Sunday", hours: "7:00 AM – 9:00 PM", open: true },
  ]);
});
