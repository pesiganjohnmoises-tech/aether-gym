import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { adminLogin, isAdminAuthenticated } from "@/lib/admin";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

// Reads cookies() and searchParams — must render at request time, not prerender.
export const instant = false;

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  await connection();
  if (await isAdminAuthenticated()) redirect("/admin/content");

  return (
    <section className="mx-auto w-full max-w-sm px-4 py-24 sm:px-6">
      <p className="kicker">Staff Only</p>
      <h1 className="mt-3 font-display text-4xl uppercase">
        Admin <span className="text-gold">Login</span>
      </h1>
      <p className="mt-3 text-sm leading-6 text-paper/50">
        Log in to edit website content and read inquiries.
      </p>
      <form action={adminLogin} className="card mt-8 space-y-4 p-6">
        {error === "1" && (
          <p role="alert" className="border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            Wrong password. Try again.
          </p>
        )}
        {error === "notset" && (
          <p role="alert" className="border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
            ADMIN_PASSWORD is not set on this deployment yet.
          </p>
        )}
        <label className="block">
          <span className="mb-2 block font-mono text-[9px] uppercase tracking-[0.16em] text-paper/55">
            Admin password
          </span>
          <input
            type="password"
            name="password"
            required
            autoFocus
            autoComplete="current-password"
            placeholder="Enter admin password"
            className="field"
          />
        </label>
        <button type="submit" className="btn-gold w-full">
          Log in
        </button>
      </form>
      <p className="mt-6 text-center text-xs text-paper/35">
        <Link href="/" className="transition-colors hover:text-gold">
          ← Back to website
        </Link>
      </p>
    </section>
  );
}
