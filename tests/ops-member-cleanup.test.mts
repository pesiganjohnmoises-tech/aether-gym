import test from "node:test";
import assert from "node:assert/strict";
import { cleanupExpiredCandidates, EXPIRED_CLEANUP_DAYS } from "../lib/ops/members-cleanup.ts";
import type { MemberView } from "../lib/ops/types.ts";

const member = (over: Partial<MemberView>): MemberView => ({
  id: "MEM-1",
  name: "Test Member",
  phone: "09170000000",
  plan: "Monthly",
  start: "2026-01-01",
  expiry: "2026-12-02",
  joinDate: "2026-01-01",
  status: "EXPIRED",
  days: -31,
  renewFrom: "2026-12-03",
  ...over,
});

test("expired cleanup targets only active-status members expired more than 30 days ago", () => {
  const views = [
    member({ id: "31d", days: -31 }),
    member({ id: "30d", days: -30 }),
    member({ id: "7d", days: -7 }),
    member({ id: "today", days: 0 }),
    member({ id: "inactive", status: "INACTIVE", days: -60 }),
    member({ id: "nodeadline", status: "ACTIVE", days: null }),
    member({ id: "expiring", status: "EXPIRING_SOON", days: 3 }),
  ];
  assert.deepEqual(
    cleanupExpiredCandidates(views).map((m) => m.id),
    ["31d"],
  );
});

test("expired cleanup supports a custom day threshold and rejects invalid thresholds", () => {
  const views = [
    member({ id: "8d", days: -8 }),
    member({ id: "7d", days: -7 }),
    member({ id: "31d", days: -31 }),
  ];
  assert.deepEqual(
    cleanupExpiredCandidates(views, 7).map((m) => m.id),
    ["8d", "31d"],
  );
  assert.deepEqual(cleanupExpiredCandidates(views, 0), []);
  assert.deepEqual(cleanupExpiredCandidates(views, 1.5), []);
  assert.equal(EXPIRED_CLEANUP_DAYS, 30);
});
