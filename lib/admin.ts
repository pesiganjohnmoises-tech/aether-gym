"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, timingSafeEqual } from "node:crypto";

const COOKIE = "aether_admin";

function tokenFor(password: string): string {
  return createHash("sha256").update(`aether::${password}`).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

export async function adminLogin(formData: FormData): Promise<void> {
  const password = String(formData.get("password") ?? "");
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    redirect("/admin/login?error=notset");
  }
  if (!safeEqual(password, expected)) {
    redirect("/admin/login?error=1");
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
  redirect("/admin/content");
}

export async function adminLogout(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
  redirect("/admin/login");
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  return !!token && safeEqual(token, tokenFor(expected));
}
