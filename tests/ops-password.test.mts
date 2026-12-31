import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { hashPassword, verifyPassword } from "../lib/ops/password.ts";

test("scrypt hashes verify and are salted", () => {
  const a = hashPassword("secret123");
  const b = hashPassword("secret123");
  assert.match(a, /^scrypt\$[0-9a-f]+\$[0-9a-f]+$/);
  assert.notEqual(a, b);
  assert.deepEqual(verifyPassword("secret123", a), { ok: true, needsUpgrade: false });
  assert.equal(verifyPassword("wrong", a).ok, false);
});

test("legacy Apps Script sha256:salt hashes verify and request upgrade", () => {
  const salt = "1e866d928c92427786be5858e7f5a900";
  const digest = createHash("sha256").update("GymOwner123" + salt, "utf8").digest("hex");
  const stored = `${digest}:${salt}`;
  assert.deepEqual(verifyPassword("GymOwner123", stored), { ok: true, needsUpgrade: true });
  assert.equal(verifyPassword("nope", stored).ok, false);
});

test("malformed stored hashes fail closed", () => {
  assert.equal(verifyPassword("x", "").ok, false);
  assert.equal(verifyPassword("x", "justhex").ok, false);
  assert.equal(verifyPassword("x", "scrypt$only").ok, false);
});
