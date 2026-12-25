"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash } from "node:crypto";

const COOKIE = "aether_admin";

function tokenFor(password: string): string {
  return createHash("sha256").update(`aether::${password}`).digest("hex");
}

export async function adminLogin(formData: FormData): Promise<void> {
  const password = String(formData.get("password") ?? "");
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    redirect("/admin/leads?error=notset");
  }
  if (password !== expected) {
    redirect("/admin/leads?error=1");
  }
  // Store only a hash of the password, never the password itself
  const store = await cookies();
  store.set(COOKIE, tokenFor(expected), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 12, // 12 hours
    path: "/",
  });
  redirect("/admin/leads");
}

export async function adminLogout(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
  redirect("/admin/leads");
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const store = await cookies();
  return store.get(COOKIE)?.value === tokenFor(expected);
}
