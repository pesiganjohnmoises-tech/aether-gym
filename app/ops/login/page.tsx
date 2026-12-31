import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { loginAction } from "@/lib/ops/actions";
import { getSessionUser } from "@/lib/ops/auth";

export const metadata: Metadata = {
  title: "Gym Ops Login",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function OpsLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await connection();
  if (await getSessionUser()) redirect("/ops");
  const { error } = await searchParams;

  return (
    <div className="ops-shell">
      <div className="ops-login">
        <div className="ops-login-card">
          <p className="kicker">Staff only</p>
          <h1 className="ops-h1 mt-2">
            Aether <span className="text-gold">Ops</span>
          </h1>
          <p className="ops-sub">Front desk &amp; management. Log in with your staff account.</p>
          <form action={loginAction} className="ops-card mt-5">
            {error ? (
              <p className="ops-notice ops-notice-err" role="alert">
                {error}
              </p>
            ) : null}
            <label className="ops-field block">
              <span className="ops-label">Username or name</span>
              <input
                className="ops-input"
                name="username"
                required
                autoFocus
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
              />
            </label>
            <label className="ops-field block">
              <span className="ops-label">Password</span>
              <input className="ops-input" type="password" name="password" required autoComplete="current-password" />
            </label>
            <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-4">
              Log in
            </button>
          </form>
          <p className="ops-sub mt-4 text-center">
            <a href="/" className="underline">
              ← Back to the website
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
