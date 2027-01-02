import { randomInt } from "node:crypto";
import { OpsError } from "./errors";
import type { Db } from "./db";
import { opsDb } from "./db";
import { audit, VOID } from "./core";
import { dateStr, formatManilaDateTime, id_, money, num, str, todayManila, validDate } from "./dates";
import type { OpsUser } from "./types";
import {
  generateVoucherCode,
  isValidVoucherCode,
  normalizeVoucherCode,
  voucherDiscount,
  voucherStatus,
  type VoucherDiscountType,
  type VoucherStatus,
} from "./vouchers-calc";

export type VoucherKind = "walkin" | "membership_new" | "membership_renew";

export type VoucherView = {
  id: string;
  code: string;
  discountType: VoucherDiscountType;
  discountValue: number;
  appliesWalkin: boolean;
  appliesMembership: boolean;
  validFrom: string;
  validUntil: string;
  maxUses: number | null;
  uses: number;
  active: boolean;
  notes: string;
  status: VoucherStatus;
  createdBy: string;
  createdAt: string;
};

export type VoucherResolution = {
  voucherId: string;
  code: string;
  discountType: VoucherDiscountType;
  discountValue: number;
  originalAmount: number;
  discount: number;
  finalAmount: number;
};

function yes(value: unknown): boolean {
  return value === true || value === "true" || value === "on" || value === "1" || value === 1;
}

function requireOwner(user: OpsUser) {
  if (user.role !== "owner") throw new OpsError("Only the owner can manage vouchers.");
}

export async function listVouchers(sql: Db = opsDb()): Promise<VoucherView[]> {
  const rows: any[] = await sql`
    SELECT v.*, count(r.id) FILTER (WHERE upper(r.status) <> ${VOID})::int AS uses
    FROM ops_vouchers v
    LEFT JOIN ops_voucher_redemptions r ON r.voucher_id = v.id
    GROUP BY v.id
    ORDER BY v.created_at DESC, v.code
  `;
  const today = todayManila();
  return rows.map((r) => {
    const validFrom = dateStr(r.valid_from);
    const validUntil = dateStr(r.valid_until);
    const maxUses = r.max_uses == null ? null : num(r.max_uses);
    const uses = num(r.uses);
    const active = Boolean(r.active);
    return {
      id: str(r.id),
      code: str(r.code),
      discountType: str(r.discount_type) === "percent" ? "percent" : "amount",
      discountValue: money(r.discount_value),
      appliesWalkin: Boolean(r.applies_walkin),
      appliesMembership: Boolean(r.applies_membership),
      validFrom,
      validUntil,
      maxUses,
      uses,
      active,
      notes: str(r.notes),
      status: voucherStatus({ active, validFrom, validUntil, maxUses }, uses, today),
      createdBy: str(r.created_by),
      createdAt: formatManilaDateTime(r.created_at),
    } satisfies VoucherView;
  });
}

export async function createVouchers(user: OpsUser, req: any) {
  requireOwner(user);
  const discountType = str(req.discountType);
  if (discountType !== "amount" && discountType !== "percent") {
    throw new OpsError("Please choose a discount type.");
  }
  const rawValue = Number(str(req.discountValue));
  const discountValue = money(rawValue);
  if (str(req.discountValue) === "" || !Number.isFinite(rawValue) || !(discountValue > 0)) {
    throw new OpsError("Please enter a valid discount value.");
  }
  if (discountType === "percent" && discountValue > 100) {
    throw new OpsError("Percentage discount cannot be more than 100%.");
  }
  if (discountValue > 1_000_000_000) throw new OpsError("Discount value is too large.");

  const appliesWalkin = yes(req.appliesWalkin);
  const appliesMembership = yes(req.appliesMembership);
  if (!appliesWalkin && !appliesMembership) {
    throw new OpsError("Choose at least one: Walk-in or Membership.");
  }

  const validFrom = str(req.validFrom);
  const validUntil = str(req.validUntil);
  if (!validDate(validFrom) || !validDate(validUntil)) throw new OpsError("Please enter valid from/until dates.");
  if (validUntil < validFrom) throw new OpsError("Valid until must be on or after valid from.");

  const maxUsesRaw = str(req.maxUses);
  let maxUses: number | null = null;
  if (maxUsesRaw !== "") {
    const parsed = Number(maxUsesRaw);
    if (!Number.isInteger(parsed) || parsed < 1) throw new OpsError("Max uses must be a whole number of at least 1.");
    maxUses = parsed;
  }

  const quantityRaw = str(req.quantity) || "1";
  const quantity = Number(quantityRaw);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    throw new OpsError("Quantity must be a whole number from 1 to 100.");
  }
  const notes = str(req.notes);

  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const created: { id: string; code: string }[] = [];
    let attempts = 0;
    const maxAttempts = quantity * 60 + 60;
    while (created.length < quantity && attempts < maxAttempts) {
      attempts += 1;
      const code = generateVoucherCode((max) => randomInt(max));
      const id = id_("VCH");
      const rows: any[] = await t`
        INSERT INTO ops_vouchers (id, code, discount_type, discount_value, applies_walkin, applies_membership,
          valid_from, valid_until, max_uses, active, notes, created_by, created_at)
        VALUES (${id}, ${code}, ${discountType}, ${discountValue}, ${appliesWalkin}, ${appliesMembership},
          ${validFrom}, ${validUntil}, ${maxUses}, TRUE, ${notes}, ${user.name}, now())
        ON CONFLICT DO NOTHING
        RETURNING id, code
      `;
      if (rows[0]) created.push({ id: str(rows[0].id), code: str(rows[0].code) });
    }
    if (created.length < quantity) {
      throw new OpsError("Could not generate enough unique codes. Please try again.");
    }
    const codes = created.map((c) => c.code);
    const summaryCodes = codes.length > 12 ? `${codes.slice(0, 12).join(", ")} +${codes.length - 12} more` : codes.join(", ");
    const discountLabel = discountType === "percent" ? `${discountValue}%` : `₱${discountValue}`;
    await audit(
      t,
      user,
      "VOUCHERS_CREATED",
      "Voucher",
      created[0].id,
      `Generated ${created.length} ${discountLabel} voucher code(s): ${summaryCodes}`,
      {
        codes,
        rules: {
          discountType,
          discountValue,
          appliesWalkin,
          appliesMembership,
          validFrom,
          validUntil,
          maxUses,
          notes,
        },
      },
      notes,
    );
    return { created, discountType, discountValue, appliesWalkin, appliesMembership, validFrom, validUntil, maxUses };
  });
}

export async function setVoucherActive(user: OpsUser, req: any) {
  requireOwner(user);
  const id = str(req.id);
  if (!id) throw new OpsError("Voucher not found.");
  const active = yes(req.active);
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const rows: any[] = await t`SELECT * FROM ops_vouchers WHERE id = ${id} FOR UPDATE`;
    const existing = rows[0];
    if (!existing) throw new OpsError("Voucher not found.");
    await t`
      UPDATE ops_vouchers
      SET active = ${active}, updated_by = ${user.name}, updated_at = now()
      WHERE id = ${id}
    `;
    await audit(
      t,
      user,
      "VOUCHER_UPDATED",
      "Voucher",
      id,
      `${active ? "Enabled" : "Disabled"} voucher ${str(existing.code)}`,
      { before: { active: Boolean(existing.active) }, after: { active } },
    );
    return { id, code: str(existing.code), active };
  });
}

/** Validates a voucher and calculates the discount. Returns null when no code was supplied. */
export async function resolveVoucher(
  t: Db,
  codeInput: unknown,
  opts: { kind: VoucherKind; originalAmount: number; today?: string },
): Promise<VoucherResolution | null> {
  const code = normalizeVoucherCode(codeInput);
  if (!code) return null;
  if (!isValidVoucherCode(code)) throw new OpsError("Voucher code not found.");

  const rows: any[] = await t`SELECT * FROM ops_vouchers WHERE lower(code) = ${code.toLowerCase()} FOR UPDATE`;
  const voucher = rows[0];
  if (!voucher) throw new OpsError("Voucher code not found.");

  const today = opts.today || todayManila();
  if (!voucher.active) throw new OpsError("This voucher is disabled.");
  const validFrom = dateStr(voucher.valid_from);
  const validUntil = dateStr(voucher.valid_until);
  if (today < validFrom) throw new OpsError(`This voucher is valid from ${validFrom}.`);
  if (today > validUntil) throw new OpsError("This voucher has expired.");

  const isWalkin = opts.kind === "walkin";
  if (isWalkin && !voucher.applies_walkin) throw new OpsError("This voucher is not valid for walk-ins.");
  if (!isWalkin && !voucher.applies_membership) throw new OpsError("This voucher is not valid for memberships.");

  const [usage] = await t`
    SELECT count(*)::int AS n FROM ops_voucher_redemptions
    WHERE voucher_id = ${voucher.id} AND upper(status) <> ${VOID}
  `;
  const uses = num(usage?.n);
  const maxUses = voucher.max_uses == null ? null : num(voucher.max_uses);
  if (maxUses != null && uses >= maxUses) throw new OpsError("This voucher has reached its usage limit.");

  const originalAmount = money(opts.originalAmount);
  if (!(originalAmount > 0)) throw new OpsError("This voucher cannot be applied to a zero amount.");
  const discountType: VoucherDiscountType = str(voucher.discount_type) === "percent" ? "percent" : "amount";
  const discountValue = money(voucher.discount_value);
  const applied = voucherDiscount(originalAmount, discountType, discountValue);
  if (!(applied.discount > 0)) throw new OpsError("This voucher cannot be applied to this amount.");

  return {
    voucherId: str(voucher.id),
    code: str(voucher.code),
    discountType,
    discountValue,
    originalAmount: applied.original,
    discount: applied.discount,
    finalAmount: applied.final,
  };
}

const KIND_LABELS: Record<VoucherKind, string> = {
  walkin: "walk-in",
  membership_new: "new membership",
  membership_renew: "membership renewal",
};

export async function recordVoucherRedemption(
  t: Db,
  user: OpsUser,
  voucher: VoucherResolution,
  info: {
    kind: VoucherKind;
    referenceId: string;
    memberId?: string;
    memberName?: string;
    shiftId?: string;
  },
): Promise<string> {
  const id = id_("VRED");
  const date = todayManila();
  await t`
    INSERT INTO ops_voucher_redemptions (id, voucher_id, code, date, kind, reference_id, member_id, member_name,
      shift_id, original_amount, discount_amount, final_amount, status, staff_id, staff_name, created_at)
    VALUES (${id}, ${voucher.voucherId}, ${voucher.code}, ${date}, ${info.kind}, ${info.referenceId || ""},
      ${info.memberId || ""}, ${info.memberName || ""}, ${info.shiftId || ""}, ${voucher.originalAmount},
      ${voucher.discount}, ${voucher.finalAmount}, 'ACTIVE', ${user.id}, ${user.name}, now())
  `;
  await audit(
    t,
    user,
    "VOUCHER_REDEEMED",
    "Voucher",
    voucher.voucherId,
    `Redeemed ${voucher.code} (${KIND_LABELS[info.kind]}): original ₱${voucher.originalAmount}, discount ₱${voucher.discount}, paid ₱${voucher.finalAmount}`,
    {
      voucherId: voucher.voucherId,
      code: voucher.code,
      kind: info.kind,
      referenceId: info.referenceId,
      memberId: info.memberId || "",
      memberName: info.memberName || "",
      shiftId: info.shiftId || "",
      originalAmount: voucher.originalAmount,
      discountAmount: voucher.discount,
      finalAmount: voucher.finalAmount,
    },
  );
  return id;
}

export async function voidWalkInRedemption(t: Db, user: OpsUser, attendanceId: string, reason: string) {
  const rows: any[] = await t`
    UPDATE ops_voucher_redemptions
    SET status = ${VOID}, voided_at = now(), void_reason = ${reason}
    WHERE reference_id = ${attendanceId} AND kind = 'walkin' AND upper(status) <> ${VOID}
    RETURNING id, voucher_id, code
  `;
  for (const row of rows) {
    await audit(
      t,
      user,
      "VOUCHER_REDEMPTION_VOIDED",
      "Voucher",
      str(row.voucher_id),
      `Voided redemption ${str(row.code)} because walk-in was removed`,
      { redemptionId: str(row.id), referenceId: attendanceId },
      reason,
    );
  }
  return rows.length;
}
