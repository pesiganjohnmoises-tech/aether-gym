import test from "node:test";
import assert from "node:assert/strict";
import {
  addMonths,
  addDays,
  dateStr,
  daysBetween,
  expiryFor,
  formatManilaDate,
  formatManilaTime,
  money,
  rangeFor,
  renewalStart,
  todayManila,
  validDate,
} from "../lib/ops/dates.ts";

test("expiryFor ends the day before the same calendar date N months later", () => {
  assert.equal(expiryFor("2026-09-01", 1), "2026-09-30");
  assert.equal(expiryFor("2026-01-31", 1), "2026-02-27");
  assert.equal(expiryFor("2026-01-15", 1), "2026-02-14");
  assert.equal(expiryFor("2024-01-31", 1), "2024-02-28");
});

test("addMonths clamps to the last day of shorter months", () => {
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonths("2024-01-31", 1), "2024-02-29");
  assert.equal(addMonths("2026-03-31", 1), "2026-04-30");
});

test("renewalStart continues from expiry unless it lapsed", () => {
  assert.equal(renewalStart("2026-12-31", "2026-12-31"), "2027-01-01");
  // Expired yesterday still renews from today.
  assert.equal(renewalStart("2026-12-30", "2026-12-31"), "2026-12-31");
  assert.equal(renewalStart("2026-12-29", "2026-12-31"), "2026-12-31");
  assert.equal(renewalStart("", "2026-12-31"), "2026-12-31");
});

test("validDate rejects impossible and malformed dates", () => {
  assert.equal(validDate("2026-02-28"), true);
  assert.equal(validDate("2026-02-29"), false);
  assert.equal(validDate("2024-02-29"), true);
  assert.equal(validDate("2026-2-3"), false);
  assert.equal(validDate(""), false);
});

test("rangeFor matches the legacy period labels and bounds", () => {
  const t = "2026-12-31"; // Thursday
  assert.deepEqual(rangeFor("today", undefined, undefined, t), { from: t, to: t, label: "Today" });
  assert.equal(rangeFor("yesterday", undefined, undefined, t).from, "2026-12-30");
  assert.equal(rangeFor("week", undefined, undefined, t).from, "2026-12-28");
  assert.equal(rangeFor("month", undefined, undefined, t).from, "2026-12-01");
  assert.deepEqual(rangeFor("all", undefined, undefined, t), { from: "0001-01-01", to: "9999-12-31", label: "All time" });
  assert.deepEqual(rangeFor("custom", "2026-12-10", "2026-12-01", t), {
    from: "2026-12-01",
    to: "2026-12-10",
    label: "2026-12-01 to 2026-12-10",
  });
  assert.throws(() => rangeFor("custom", "bad", "2026-12-01", t));
});

test("todayManila uses Asia/Manila around the UTC date rollover", () => {
  // 2026-12-31 16:30 UTC is 2027-01-01 00:30 in Manila.
  assert.equal(todayManila(new Date("2026-12-31T16:30:00Z")), "2027-01-01");
  assert.equal(todayManila(new Date("2026-12-31T15:59:59Z")), "2026-12-31");
});

test("manila formatting and Postgres date values", () => {
  const instant = new Date("2026-12-31T16:30:05Z");
  assert.equal(formatManilaDate(instant), "2027-01-01");
  assert.equal(formatManilaTime(instant), "00:30");
  assert.equal(dateStr(new Date("2026-12-31T00:00:00Z")), "2026-12-31");
  assert.equal(dateStr("2026-12-31"), "2026-12-31");
});

test("date math and money rounding", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(daysBetween("2026-12-31", "2027-01-01"), 1);
  assert.equal(money(10.005), 10.01);
  assert.equal(money("85.5"), 85.5);
  assert.equal(money(undefined), 0);
});
