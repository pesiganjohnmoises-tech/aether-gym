import test from "node:test";
import assert from "node:assert/strict";
import { parseAttendanceId } from "../lib/ops/walkin.ts";

test("parseAttendanceId accepts positive integer IDs and trims whitespace", () => {
  assert.equal(parseAttendanceId(" 42 "), "42");
  assert.equal(parseAttendanceId(7), "7");
});

test("parseAttendanceId rejects empty and non-numeric IDs", () => {
  for (const value of ["", " ", "abc", "1.5", "-1", "1e3", null, undefined]) {
    assert.equal(parseAttendanceId(value), null);
  }
});
