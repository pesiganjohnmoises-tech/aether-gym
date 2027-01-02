"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { login, logout, requireRole } from "./auth";
import { isOpsError } from "./errors";
import type { DeskSaleState, OpsUser, Role } from "./types";
import { startShift, walkIn, voidWalkIn, sell, endShift, closeShiftByOwner, type SaleItem } from "./shifts";
import { addMember, renewMember, updateMember, deleteMember, cleanupExpiredMembers } from "./members";
import { EXPIRED_CLEANUP_DAYS } from "./members-cleanup";
import { editSale } from "./sales";
import { saveExpense, saveStaffExpenseCategory, staffExpense } from "./expenses";
import { saveProduct, restock, adjustStock } from "./inventory";
import {
  addCoachingPackage,
  addCoachingSession,
  clearCoachingData,
  coachingPayment,
  completeCoachingSession,
  updateCoachingPackage,
} from "./coaching";
import { saveStaff } from "./staff";
import { saveSettings } from "./core";
import { saveTreasurySettings, saveTreasuryAdjustment, voidTreasuryAdjustment } from "./treasury";
import { createVouchers, setVoucherActive } from "./vouchers";

function f(fd: FormData, name: string): string {
  const v = fd.get(name);
  return typeof v === "string" ? v.trim() : "";
}

function safeReturn(fd: FormData, fallback: string): string {
  const v = f(fd, "_return");
  return v.startsWith("/ops") && !v.startsWith("//") ? v : fallback;
}

function noticeUrl(base: string, key: "msg" | "error", text: string): string {
  const hashAt = base.indexOf("#");
  const hash = hashAt >= 0 ? base.slice(hashAt) : "";
  const withoutHash = hashAt >= 0 ? base.slice(0, hashAt) : base;
  const [path, query = ""] = withoutHash.split("?");
  const params = new URLSearchParams(query);
  params.delete("msg");
  params.delete("error");
  params.set(key, text);
  return `${path}?${params.toString()}${hash}`;
}

async function runAction(
  fd: FormData,
  fallback: string,
  roles: Role[],
  fn: (user: OpsUser) => Promise<string | void>,
): Promise<void> {
  const user = await requireRole(...roles);
  const returnTo = safeReturn(fd, fallback);
  let key: "msg" | "error" = "msg";
  let text = "Saved.";
  try {
    const result = await fn(user);
    if (typeof result === "string" && result) text = result;
  } catch (err) {
    key = "error";
    if (isOpsError(err)) {
      text = err.message;
    } else {
      console.error(`Ops action failed (${returnTo}):`, err);
      text = "Unable to save. Please try again.";
    }
  }
  revalidatePath("/ops", "layout");
  redirect(noticeUrl(returnTo, key, text));
}

// ---------- Auth ----------

export async function loginAction(fd: FormData): Promise<void> {
  const res = await login(f(fd, "username"), String(fd.get("password") ?? ""));
  if (!res.ok) redirect("/ops/login?error=" + encodeURIComponent(res.error));
  redirect("/ops");
}

export async function logoutAction(): Promise<void> {
  await logout();
}

// ---------- Desk (attendant + owner) ----------

export async function startShiftAction(fd: FormData): Promise<void> {
  await runAction(fd, "/ops/desk", ["owner", "attendant"], async (user) => {
    await startShift(user);
    return "Shift started.";
  });
}

export async function walkInAction(fd: FormData): Promise<void> {
  const method = f(fd, "method") || "Cash";
  const voucher = f(fd, "voucher");
  await runAction(fd, "/ops/desk", ["owner", "attendant"], async (user) => {
    const res = await walkIn(user, method, voucher);
    return res.voucher
      ? `Walk-in recorded. Voucher ${res.voucher.code}: −₱${res.voucher.discount} (paid ₱${res.voucher.finalAmount}).`
      : "Walk-in recorded.";
  });
}

export async function voidWalkInAction(fd: FormData): Promise<void> {
  const id = f(fd, "id");
  await runAction(fd, "/ops/desk", ["owner", "attendant"], async (user) => {
    await voidWalkIn(user, id);
    return "Walk-in deleted.";
  });
}

function saleItemsFrom(fd: FormData): SaleItem[] {
  const items: SaleItem[] = [];
  for (const [key, value] of fd.entries()) {
    if (key.startsWith("qty_") && typeof value === "string") {
      const qty = Number(value);
      if (qty > 0) items.push({ sku: key.slice(4), qty });
    }
  }
  return items;
}

export async function sellDeskAction(_prev: DeskSaleState, fd: FormData): Promise<DeskSaleState> {
  const items = saleItemsFrom(fd);
  const method = f(fd, "method") || "Cash";
  const user = await requireRole("owner", "attendant");
  try {
    const res = await sell(user, items, method);
    revalidatePath("/ops", "layout");
    return { ok: true, message: `Charged ₱${res.total}.` };
  } catch (err) {
    if (isOpsError(err)) return { ok: false, message: err.message };
    console.error("Ops action failed (/ops/desk/products):", err);
    return { ok: false, message: "Unable to save. Please try again." };
  }
}

export async function addMemberAction(fd: FormData): Promise<void> {
  const req = {
    name: f(fd, "name"),
    phone: f(fd, "phone"),
    email: f(fd, "email"),
    plan: f(fd, "plan"),
    startDate: f(fd, "startDate"),
    method: f(fd, "method"),
    voucher: f(fd, "voucher"),
  };
  await runAction(fd, "/ops/desk", ["owner", "attendant"], async (user) => {
    const res = await addMember(user, req);
    const voucher = res.voucher
      ? ` · Voucher ${res.voucher.code}: −₱${res.voucher.discount} (paid ₱${res.voucher.finalAmount})`
      : "";
    return `Added ${req.name}${voucher}${res.coachingAdded ? ` · +${res.coachingAdded} coaching sessions` : ""}.`;
  });
}

export async function renewMemberAction(fd: FormData): Promise<void> {
  const req = {
    memberId: f(fd, "memberId"),
    plan: f(fd, "plan"),
    startDate: f(fd, "startDate"),
    method: f(fd, "method"),
    voucher: f(fd, "voucher"),
  };
  await runAction(fd, "/ops/desk", ["owner", "attendant"], async (user) => {
    const res = await renewMember(user, req);
    const voucher = res.voucher
      ? ` · Voucher ${res.voucher.code}: −₱${res.voucher.discount} (paid ₱${res.voucher.finalAmount})`
      : "";
    return `Renewed${voucher}${res.coachingAdded ? ` · +${res.coachingAdded} coaching sessions` : ""}.`;
  });
}

export async function staffExpenseAction(fd: FormData): Promise<void> {
  const req = {
    categoryId: f(fd, "categoryId"),
    description: f(fd, "description"),
    amount: f(fd, "amount"),
    method: f(fd, "method") || "Cash",
    notes: f(fd, "notes"),
  };
  await runAction(fd, "/ops/desk", ["owner", "attendant"], async (user) => {
    await staffExpense(user, req);
    return "Expense recorded.";
  });
}

export async function endShiftAction(fd: FormData): Promise<void> {
  const req = { actualCash: f(fd, "actualCash"), notes: f(fd, "notes"), shiftId: f(fd, "shiftId") };
  await runAction(fd, "/ops/desk", ["owner", "attendant"], async (user) => {
    const res = await endShift(user, req);
    const diff = res.summary.difference;
    return `Shift submitted. Cash difference: ₱${diff}.`;
  });
}

// ---------- Owner ----------

export async function updateMemberAction(fd: FormData): Promise<void> {
  const note = f(fd, "note");
  const req = {
    id: f(fd, "id"),
    name: f(fd, "name"),
    phone: f(fd, "phone"),
    plan: f(fd, "plan"),
    startDate: f(fd, "startDate"),
    expiryDate: f(fd, "expiryDate"),
    status: f(fd, "status"),
    reason: `${f(fd, "reason")}${note ? `: ${note}` : ""}`,
  };
  await runAction(fd, "/ops/members", ["owner"], async (user) => {
    await updateMember(user, req);
    return "Member updated.";
  });
}

export async function deleteMemberAction(fd: FormData): Promise<void> {
  const req = { id: f(fd, "id"), reason: f(fd, "reason") };
  await runAction(fd, "/ops/members", ["owner"], async (user) => {
    await deleteMember(user, req);
    return "Member deleted.";
  });
}

export async function cleanupExpiredMembersAction(fd: FormData): Promise<void> {
  const days = Number(f(fd, "days") || EXPIRED_CLEANUP_DAYS);
  const confirm = f(fd, "confirm");
  await runAction(fd, "/ops/members", ["owner"], async (user) => {
    const res = await cleanupExpiredMembers(user, { days, dryRun: confirm !== "DELETE" });
    return res.dryRun
      ? `Dry run: ${res.count} member(s) expired more than ${res.days} days. Nothing deleted.`
      : `Deleted ${res.deleted} expired member(s).`;
  });
}

export async function editSaleAction(fd: FormData): Promise<void> {
  const req = { id: f(fd, "id"), sku: f(fd, "sku"), qty: f(fd, "qty"), reason: f(fd, "reason") };
  await runAction(fd, "/ops/sales", ["owner"], async (user) => {
    const res = await editSale(user, req);
    return res.summary;
  });
}

export async function saveExpenseAction(fd: FormData): Promise<void> {
  const req = {
    id: f(fd, "id"),
    date: f(fd, "date"),
    category: f(fd, "category"),
    description: f(fd, "description"),
    amount: f(fd, "amount"),
    method: f(fd, "method") || "Cash",
    notes: f(fd, "notes"),
    reason: f(fd, "reason"),
    void: f(fd, "void") === "true",
  };
  await runAction(fd, "/ops/expenses", ["owner"], async (user) => {
    await saveExpense(user, req);
    return req.void ? "Expense voided." : "Expense saved.";
  });
}

export async function saveStaffExpenseCategoryAction(fd: FormData): Promise<void> {
  const req = {
    id: f(fd, "id"),
    name: f(fd, "name"),
    active: f(fd, "active") === "true",
  };
  await runAction(fd, "/ops/expenses?tab=categories", ["owner"], async (user) => {
    await saveStaffExpenseCategory(user, req);
    return "Category saved.";
  });
}

export async function saveProductAction(fd: FormData): Promise<void> {
  const activeRaw = fd.get("active");
  const req = {
    sku: f(fd, "sku"),
    name: f(fd, "name"),
    category: f(fd, "category") || "Other",
    price: f(fd, "price"),
    threshold: f(fd, "threshold"),
    qty: f(fd, "qty"),
    active: activeRaw === null ? undefined : f(fd, "active") === "true",
  };
  await runAction(fd, "/ops/inventory", ["owner"], async (user) => {
    await saveProduct(user, req);
    return req.sku ? "Product updated." : "Product added.";
  });
}

export async function restockAction(fd: FormData): Promise<void> {
  const req = { sku: f(fd, "sku"), qty: f(fd, "qty"), note: f(fd, "note") };
  await runAction(fd, "/ops/inventory", ["owner"], async (user) => {
    const res = await restock(user, req);
    return `Restocked ${res.name}. New stock: ${res.qty}.`;
  });
}

export async function adjustStockAction(fd: FormData): Promise<void> {
  const note = f(fd, "note");
  const req = {
    sku: f(fd, "sku"),
    count: f(fd, "count"),
    reason: `${f(fd, "reason")}${note ? `: ${note}` : ""}`,
  };
  await runAction(fd, "/ops/inventory", ["owner"], async (user) => {
    const res = await adjustStock(user, req);
    return `Adjusted ${res.name}: ${res.qty} in stock.`;
  });
}

export async function closeShiftByOwnerAction(fd: FormData): Promise<void> {
  const req = { shiftId: f(fd, "shiftId"), actualCash: f(fd, "actualCash"), notes: f(fd, "notes") };
  await runAction(fd, "/ops/shifts", ["owner"], async (user) => {
    await closeShiftByOwner(user, req);
    return "Shift closed.";
  });
}

export async function generateVouchersAction(fd: FormData): Promise<void> {
  const req = {
    discountType: f(fd, "discountType"),
    discountValue: f(fd, "discountValue"),
    appliesWalkin: f(fd, "appliesWalkin"),
    appliesMembership: f(fd, "appliesMembership"),
    validFrom: f(fd, "validFrom"),
    validUntil: f(fd, "validUntil"),
    maxUses: f(fd, "maxUses"),
    quantity: f(fd, "quantity"),
    notes: f(fd, "notes"),
  };
  await runAction(fd, "/ops/vouchers", ["owner"], async (user) => {
    const res = await createVouchers(user, req);
    return `Generated ${res.created.length} voucher code${res.created.length === 1 ? "" : "s"}.`;
  });
}

export async function setVoucherActiveAction(fd: FormData): Promise<void> {
  const req = { id: f(fd, "id"), active: f(fd, "active") };
  await runAction(fd, "/ops/vouchers", ["owner"], async (user) => {
    const res = await setVoucherActive(user, req);
    return `${res.active ? "Enabled" : "Disabled"} voucher ${res.code}.`;
  });
}

export async function addCoachingPackageAction(fd: FormData): Promise<void> {
  const req = {
    memberId: f(fd, "memberId"),
    packageName: f(fd, "packageName"),
    sessions: f(fd, "sessions"),
    price: f(fd, "price"),
    paid: f(fd, "paid"),
    method: f(fd, "method"),
    date: f(fd, "date"),
    expiryDate: f(fd, "expiryDate"),
    coach: f(fd, "coach"),
    notes: f(fd, "notes"),
  };
  await runAction(fd, "/ops/coaching", ["owner"], async (user) => {
    const c = await addCoachingPackage(user, req);
    return `Coaching package added for ${c.client}.`;
  });
}

export async function coachingPaymentAction(fd: FormData): Promise<void> {
  const req = {
    packageId: f(fd, "packageId"),
    amount: f(fd, "amount"),
    method: f(fd, "method"),
    notes: f(fd, "notes"),
  };
  await runAction(fd, "/ops/coaching", ["owner"], async (user) => {
    const c = await coachingPayment(user, req);
    return `Payment recorded. Balance: ₱${c.balance}.`;
  });
}

export async function updateCoachingPackageAction(fd: FormData): Promise<void> {
  const req = {
    packageId: f(fd, "packageId"),
    packageName: f(fd, "packageName"),
    total: f(fd, "total"),
    used: f(fd, "used"),
    price: f(fd, "price"),
    coach: f(fd, "coach"),
    expiryDate: f(fd, "expiryDate"),
    notes: f(fd, "notes"),
    reason: f(fd, "reason"),
  };
  await runAction(fd, "/ops/coaching", ["owner"], async (user) => {
    await updateCoachingPackage(user, req);
    return "Coaching package updated.";
  });
}

export async function clearCoachingDataAction(fd: FormData): Promise<void> {
  const mode = f(fd, "mode");
  const confirm = f(fd, "confirm");
  await runAction(fd, "/ops/coaching", ["owner"], async (user) => {
    const res = await clearCoachingData(user, {
      sessionsOnly: mode === "sessions",
      dryRun: confirm !== "DELETE",
    });
    return res.dryRun
      ? `Dry run: ${res.sessions} coaching session(s) and ${res.packages} package(s) would be deleted. Nothing deleted.`
      : `Deleted ${res.deletedSessions} coaching session(s) and ${res.deletedPackages} package(s).`;
  });
}

export async function saveTreasurySettingsAction(fd: FormData): Promise<void> {
  const req = {
    openingDate: f(fd, "openingDate"),
    openingCash: f(fd, "openingCash"),
    openingGcash: f(fd, "openingGcash"),
  };
  await runAction(fd, "/ops/treasury", ["owner"], async (user) => {
    await saveTreasurySettings(user, req);
    return "Opening balances saved.";
  });
}

export async function saveTreasuryAdjustmentAction(fd: FormData): Promise<void> {
  const req = {
    date: f(fd, "date"),
    account: f(fd, "account"),
    direction: f(fd, "direction"),
    amount: f(fd, "amount"),
    reason: f(fd, "reason"),
    notes: f(fd, "notes"),
  };
  await runAction(fd, "/ops/treasury", ["owner"], async (user) => {
    const a = await saveTreasuryAdjustment(user, req);
    return `Adjustment saved: ${a.amount > 0 ? "+" : "−"}₱${Math.abs(a.amount)} ${a.account}.`;
  });
}

export async function voidTreasuryAdjustmentAction(fd: FormData): Promise<void> {
  const req = { id: f(fd, "id"), reason: f(fd, "reason") };
  await runAction(fd, "/ops/treasury", ["owner"], async (user) => {
    await voidTreasuryAdjustment(user, req);
    return "Adjustment voided.";
  });
}

export async function addCoachingSessionAction(fd: FormData): Promise<void> {
  const user = await requireRole("owner", "coach");
  const req = {
    packageId: f(fd, "packageId"),
    memberId: f(fd, "memberId"),
    coach: f(fd, "coach"),
    date: f(fd, "date"),
    notes: f(fd, "notes"),
    status: f(fd, "status") || "COMPLETED",
  };
  await runAction(fd, user.role === "coach" ? "/ops/coach" : "/ops/sessions", ["owner", "coach"], async (u) => {
    await addCoachingSession(u, req);
    return "Coaching session recorded.";
  });
}

export async function completeCoachingSessionAction(fd: FormData): Promise<void> {
  const req = { sessionId: f(fd, "sessionId") };
  await runAction(fd, "/ops/coach", ["owner", "coach"], async (user) => {
    await completeCoachingSession(user, req);
    return "Session completed.";
  });
}

export async function saveStaffAction(fd: FormData): Promise<void> {
  const activeRaw = fd.get("active");
  const req = {
    id: f(fd, "id"),
    name: f(fd, "name"),
    username: f(fd, "username"),
    role: f(fd, "role"),
    password: f(fd, "password"),
    active: activeRaw === null ? undefined : f(fd, "active") === "true",
  };
  await runAction(fd, "/ops/staff", ["owner"], async (user) => {
    await saveStaff(user, req);
    return "Staff saved.";
  });
}

export async function saveSettingsAction(fd: FormData): Promise<void> {
  const splitList = (v: string) =>
    v
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  const ids = fd.getAll("plan_id").map(String);
  const names = fd.getAll("plan_name").map(String);
  const months = fd.getAll("plan_months").map(String);
  const prices = fd.getAll("plan_price").map(String);
  const coachings = fd.getAll("plan_coaching").map(String);
  const actives = fd.getAll("plan_active").map(String);
  const plans = names
    .map((name, i) => ({
      id: ids[i] || null,
      name: name.trim(),
      months: months[i] || "1",
      price: prices[i] || "0",
      coaching: coachings[i] || "0",
      active: actives[i] === "true",
    }))
    .filter((p) => p.name !== "" || Boolean(p.id));
  const req = {
    walkInFee: f(fd, "walkInFee"),
    expiringDays: f(fd, "expiringDays"),
    categories: splitList(f(fd, "categories")),
    coaches: splitList(f(fd, "coaches")),
    plans,
  };
  await runAction(fd, "/ops/settings", ["owner"], async (user) => {
    await saveSettings(user, req);
    return "Settings saved.";
  });
}
