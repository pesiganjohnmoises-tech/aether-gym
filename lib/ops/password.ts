// Password hashing for the staff ops app.
// New hashes use scrypt (`scrypt$<salt>$<hash>`). Legacy Apps Script hashes
// (`sha256(password + salt) hex:salt`) still verify and are upgraded on login.

import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export type PasswordCheck = { ok: boolean; needsUpgrade: boolean };

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}

export function hashPassword(password: string, salt?: string): string {
  const s = salt || randomBytes(16).toString("hex");
  const key = scryptSync(password, s, 32).toString("hex");
  return `scrypt$${s}$${key}`;
}

export function verifyPassword(password: string, stored: string): PasswordCheck {
  const value = String(stored || "");
  if (!value) return { ok: false, needsUpgrade: false };

  if (value.startsWith("scrypt$")) {
    const [, salt, hash] = value.split("$");
    if (!salt || !hash) return { ok: false, needsUpgrade: false };
    const key = scryptSync(password, salt, 32).toString("hex");
    return { ok: safeEqualHex(key, hash), needsUpgrade: false };
  }

  // Legacy Apps Script format: "<sha256 hex>:<salt>"
  const [hash, salt] = value.split(":");
  if (!hash || !salt) return { ok: false, needsUpgrade: false };
  const calc = createHash("sha256").update(password + salt, "utf8").digest("hex");
  const ok = safeEqualHex(calc, hash);
  return { ok, needsUpgrade: ok };
}
