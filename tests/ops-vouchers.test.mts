import test from "node:test";
import assert from "node:assert/strict";
import {
  generateVoucherCode,
  isValidVoucherCode,
  normalizeVoucherCode,
  voucherDiscount,
  voucherStatus,
} from "../lib/ops/vouchers-calc.ts";

test("voucher codes normalize to uppercase 5-character letters and numbers", () => {
  assert.equal(normalizeVoucherCode(" 7k2pq "), "7K2PQ");
  assert.equal(isValidVoucherCode("7K2PQ"), true);
  assert.equal(isValidVoucherCode("A1B2C"), true);
  assert.equal(isValidVoucherCode("ABCD"), false);
  assert.equal(isValidVoucherCode("ABCDEF"), false);
  assert.equal(isValidVoucherCode("7K-2P"), false);
  assert.equal(isValidVoucherCode("7k2pq"), false);
});

test("generateVoucherCode produces 5 random characters from the alphabet", () => {
  const picks = [33, 10, 28, 15, 16];
  let index = 0;
  const code = generateVoucherCode((max) => {
    const value = picks[index++];
    assert.equal(max, 36);
    return value;
  });
  assert.equal(code, "7K2PQ");
  assert.equal(code.length, 5);
  assert.match(code, /^[A-Z0-9]{5}$/);
});

test("voucherDiscount supports fixed and percent discounts capped at the original amount", () => {
  assert.deepEqual(voucherDiscount(850, "percent", 10), { original: 850, discount: 85, final: 765 });
  assert.deepEqual(voucherDiscount(850, "amount", 50), { original: 850, discount: 50, final: 800 });
  assert.deepEqual(voucherDiscount(70, "amount", 100), { original: 70, discount: 70, final: 0 });
  assert.deepEqual(voucherDiscount(99.99, "percent", 5), { original: 99.99, discount: 5, final: 94.99 });
  assert.deepEqual(voucherDiscount(850, "percent", 150), { original: 850, discount: 850, final: 0 });
  assert.deepEqual(voucherDiscount(850, "amount", -5), { original: 850, discount: 0, final: 850 });
});

test("voucherStatus handles disabled, upcoming, expired, used-up, and active windows", () => {
  const base = { active: true, validFrom: "2027-01-02", validUntil: "2027-01-10", maxUses: 2 as number | null };
  assert.equal(voucherStatus(base, 0, "2027-01-02"), "active");
  assert.equal(voucherStatus(base, 0, "2027-01-10"), "active");
  assert.equal(voucherStatus(base, 1, "2027-01-05"), "active");
  assert.equal(voucherStatus(base, 2, "2027-01-05"), "used_up");
  assert.equal(voucherStatus({ ...base, maxUses: null }, 99, "2027-01-05"), "active");
  assert.equal(voucherStatus(base, 0, "2027-01-01"), "upcoming");
  assert.equal(voucherStatus(base, 0, "2027-01-11"), "expired");
  assert.equal(voucherStatus({ ...base, active: false }, 0, "2027-01-05"), "disabled");
});
