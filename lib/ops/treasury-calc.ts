export type TreasuryAccount = "Cash" | "GCash";

export type TreasuryEntryKind = "income" | "expense" | "adjustment";

export type TreasuryEntry = {
  account: TreasuryAccount;
  kind: TreasuryEntryKind;
  /** Signed: income positive, expense negative, adjustments positive (add) or negative (deduct). */
  amount: number;
};

export type TreasuryTotals = {
  cash: number;
  gcash: number;
  total: number;
  cashIncome: number;
  cashExpenses: number;
  cashAdjustments: number;
  gcashIncome: number;
  gcashExpenses: number;
  gcashAdjustments: number;
};

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function num(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Cash/GCash accounts only; blank methods can optionally count as Cash. */
export function treasuryAccount(method: unknown, blankIsCash = false): TreasuryAccount | null {
  const value = String(method ?? "").trim().toLowerCase();
  if (!value) return blankIsCash ? "Cash" : null;
  if (value === "cash") return "Cash";
  if (value === "gcash") return "GCash";
  return null;
}

export function computeTreasuryTotals(
  opening: { cash: number; gcash: number },
  entries: TreasuryEntry[],
): TreasuryTotals {
  let cashIncome = 0;
  let cashExpenses = 0;
  let cashAdjustments = 0;
  let gcashIncome = 0;
  let gcashExpenses = 0;
  let gcashAdjustments = 0;

  for (const entry of entries) {
    const amount = num(entry.amount);
    if (entry.account === "Cash") {
      if (entry.kind === "income") cashIncome += amount;
      else if (entry.kind === "expense") cashExpenses += amount;
      else cashAdjustments += amount;
    } else {
      if (entry.kind === "income") gcashIncome += amount;
      else if (entry.kind === "expense") gcashExpenses += amount;
      else gcashAdjustments += amount;
    }
  }

  cashIncome = roundMoney(cashIncome);
  cashExpenses = roundMoney(cashExpenses);
  cashAdjustments = roundMoney(cashAdjustments);
  gcashIncome = roundMoney(gcashIncome);
  gcashExpenses = roundMoney(gcashExpenses);
  gcashAdjustments = roundMoney(gcashAdjustments);

  const cash = roundMoney(num(opening.cash) + cashIncome + cashExpenses + cashAdjustments);
  const gcash = roundMoney(num(opening.gcash) + gcashIncome + gcashExpenses + gcashAdjustments);

  return {
    cash,
    gcash,
    total: roundMoney(cash + gcash),
    cashIncome,
    cashExpenses,
    cashAdjustments,
    gcashIncome,
    gcashExpenses,
    gcashAdjustments,
  };
}
