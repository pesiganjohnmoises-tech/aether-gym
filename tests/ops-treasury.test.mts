import test from "node:test";
import assert from "node:assert/strict";
import { computeTreasuryTotals, treasuryAccount, type TreasuryEntry } from "../lib/ops/treasury-calc.ts";

test("treasuryAccount classifies Cash and GCash and ignores other methods", () => {
  assert.equal(treasuryAccount("Cash"), "Cash");
  assert.equal(treasuryAccount(" cash "), "Cash");
  assert.equal(treasuryAccount("GCash"), "GCash");
  assert.equal(treasuryAccount(" gcash "), "GCash");
  assert.equal(treasuryAccount("Bank Transfer"), null);
  assert.equal(treasuryAccount("Card"), null);
  assert.equal(treasuryAccount("Other"), null);
  assert.equal(treasuryAccount(""), null);
  assert.equal(treasuryAccount("", true), "Cash");
  assert.equal(treasuryAccount("   ", true), "Cash");
});

test("computeTreasuryTotals adds income, subtracts expenses, and applies signed adjustments", () => {
  const entries: TreasuryEntry[] = [
    { account: "Cash", kind: "income", amount: 70 },
    { account: "Cash", kind: "expense", amount: -30 },
    { account: "Cash", kind: "adjustment", amount: -200 },
    { account: "GCash", kind: "income", amount: 150 },
    { account: "GCash", kind: "expense", amount: -50 },
    { account: "GCash", kind: "adjustment", amount: 100 },
  ];
  const totals = computeTreasuryTotals({ cash: 1000, gcash: 500 }, entries);
  assert.deepEqual(totals, {
    cash: 840,
    gcash: 700,
    total: 1540,
    cashIncome: 70,
    cashExpenses: -30,
    cashAdjustments: -200,
    gcashIncome: 150,
    gcashExpenses: -50,
    gcashAdjustments: 100,
  });
});

test("computeTreasuryTotals rounds floating point money to two decimals", () => {
  const totals = computeTreasuryTotals(
    { cash: 0.1, gcash: 0.2 },
    [
      { account: "Cash", kind: "income", amount: 0.2 },
      { account: "GCash", kind: "expense", amount: -0.1 },
    ],
  );
  assert.equal(totals.cash, 0.3);
  assert.equal(totals.gcash, 0.1);
  assert.equal(totals.total, 0.4);
});
