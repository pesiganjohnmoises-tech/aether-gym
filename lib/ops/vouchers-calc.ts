export const VOUCHER_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
export const VOUCHER_CODE_LENGTH = 5;

export type VoucherDiscountType = "amount" | "percent";
export type VoucherStatus = "active" | "upcoming" | "expired" | "used_up" | "disabled";

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function num(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function normalizeVoucherCode(value: unknown): string {
  return String(value ?? "").trim().toUpperCase();
}

export function isValidVoucherCode(code: string): boolean {
  return /^[A-Z0-9]{5}$/.test(code);
}

/** Generates a 5-character code using the supplied random integer source (0..maxExclusive-1). */
export function generateVoucherCode(randomIndex: (maxExclusive: number) => number): string {
  let code = "";
  for (let i = 0; i < VOUCHER_CODE_LENGTH; i += 1) {
    const raw = Number(randomIndex(VOUCHER_ALPHABET.length));
    const index = Number.isFinite(raw) ? Math.floor(raw) : 0;
    const safe = Math.max(0, Math.min(VOUCHER_ALPHABET.length - 1, index));
    code += VOUCHER_ALPHABET[safe];
  }
  return code;
}

export function voucherDiscount(
  originalAmount: number,
  type: VoucherDiscountType,
  value: number,
): { original: number; discount: number; final: number } {
  const original = roundMoney(Math.max(0, num(originalAmount)));
  const discountValue = Math.max(0, num(value));
  const raw = type === "percent" ? (original * discountValue) / 100 : discountValue;
  const discount = Math.min(original, roundMoney(raw));
  return { original, discount, final: roundMoney(original - discount) };
}

export function voucherStatus(
  voucher: { active: boolean; validFrom: string; validUntil: string; maxUses: number | null },
  uses: number,
  today: string,
): VoucherStatus {
  if (!voucher.active) return "disabled";
  if (today < voucher.validFrom) return "upcoming";
  if (today > voucher.validUntil) return "expired";
  if (voucher.maxUses != null && uses >= voucher.maxUses) return "used_up";
  return "active";
}
