export type Role = "owner" | "attendant" | "coach";

export type OpsUser = {
  id: string;
  name: string;
  role: Role;
};

export type MemberStatus = "ACTIVE" | "EXPIRING_SOON" | "EXPIRED" | "INACTIVE";

export type MemberView = {
  id: string;
  name: string;
  phone: string;
  plan: string;
  start: string;
  expiry: string;
  joinDate: string;
  status: MemberStatus;
  days: number | null;
  renewFrom: string;
};

export type Plan = {
  id: string | null;
  name: string;
  months: number;
  price: number;
  active: boolean;
  coaching: number;
};

export type ProductView = {
  sku: string;
  name: string;
  category: string;
  qty: number;
  price: number;
  threshold: number;
  active: boolean;
  status: "OUT" | "CRITICAL" | "LOW" | "GOOD";
  lastRestock: string;
};

export type ShiftStats = {
  walkIns: number;
  walkInSales: number;
  itemsSold: number;
  productSales: number;
  membershipSales: number;
  coachingSales: number;
  nonCashSales: number;
  gcashSales: number;
  cashSales: number;
  grossSales: number;
  cashExpenses: number;
  totalSales: number;
  expectedCash: number;
  byProduct: { name: string; qty: number; amount: number }[];
  walkInPayments: { id: string; time: string; amount: number; method: string }[];
  payments: { time: string; name: string; item: string; amount: number; method: string; type: string }[];
  expenses: { description: string; amount: number; method: string }[];
};

export type ShiftSnapshot = ShiftStats & { id: string; start: string };

export type DeskSaleState = { ok: boolean; message: string } | null;

export type CoachingStatus = "ACTIVE" | "DONE" | "EXPIRED";

export type CoachingView = {
  id: string;
  date: string;
  time: string;
  memberId: string;
  client: string;
  packageName: string;
  total: number;
  used: number;
  remaining: number;
  coach: string;
  amount: number;
  paid: number;
  price: number;
  balance: number;
  expiry: string;
  method: string;
  status: CoachingStatus;
  lastUsedAt: string;
};
