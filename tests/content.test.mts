import test from "node:test";
import assert from "node:assert/strict";
import { formatTime, hoursFor, type ScheduleDay } from "../lib/content.ts";

const day = (open: number | null, close: number | null): ScheduleDay => ({ open, close });

test("formatTime renders 12-hour times without a leading zero", () => {
  assert.equal(formatTime(0), "12:00 AM");
  assert.equal(formatTime(5 * 60), "5:00 AM");
  assert.equal(formatTime(12 * 60), "12:00 PM");
  assert.equal(formatTime(20 * 60 + 30), "8:30 PM");
  assert.equal(formatTime(21 * 60), "9:00 PM");
});

test("hoursFor groups consecutive days with the same schedule", () => {
  const week: ScheduleDay[] = [
    day(null, null), // Sunday
    day(300, 1260), // Monday
    day(300, 1260), // Tuesday
    day(300, 1260), // Wednesday
    day(300, 1260), // Thursday
    day(300, 1260), // Friday
    day(360, 1200), // Saturday
  ];

  assert.deepEqual(hoursFor(week), [
    { days: "Monday – Friday", time: "5:00 AM – 9:00 PM" },
    { days: "Saturday", time: "6:00 AM – 8:00 PM" },
    { days: "Sunday", time: "Closed" },
  ]);
});

test("hoursFor handles a seven-day schedule and a closed day mid-week", () => {
  const everyDay = Array.from({ length: 7 }, () => day(420, 1260));
  assert.deepEqual(hoursFor(everyDay), [{ days: "Monday – Sunday", time: "7:00 AM – 9:00 PM" }]);

  const closedMidweek: ScheduleDay[] = [
    day(420, 1260), // Sunday
    day(420, 1260), // Monday
    day(420, 1260), // Tuesday
    day(null, null), // Wednesday
    day(420, 1260), // Thursday
    day(420, 1260), // Friday
    day(420, 1260), // Saturday
  ];
  assert.deepEqual(hoursFor(closedMidweek), [
    { days: "Monday – Tuesday", time: "7:00 AM – 9:00 PM" },
    { days: "Wednesday", time: "Closed" },
    { days: "Thursday – Sunday", time: "7:00 AM – 9:00 PM" },
  ]);
});
