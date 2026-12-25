import type { Metadata } from "next";
import Link from "next/link";
import { RATES, COACHING_NOTE } from "@/lib/content";

export const metadata: Metadata = {
  title: "Rates & Plans",
  description:
    "Aether Gym Tagudin membership rates: Student ₱800/month, Regular ₱850/month, walk-in ₱70/session, plus personal coaching.",
};

export default function RatesPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <p className="kicker">Membership</p>
      <h1 className="mt-3 font-display text-5xl uppercase tracking-[0.04em] sm:text-6xl">
        Rates &amp; <span className="text-gold">Plans</span>
      </h1>
      <p className="mt-5 max-w-xl font-heading text-lg text-paper/70">
        No hidden fees. No signup charges. Pick what fits you — change anytime.
      </p>

      <div className="mt-12 grid gap-5 md:grid-cols-3">
        {RATES.map((r) => (
          <div key={r.name} className="card flex flex-col p-7">
            <h2 className="font-heading text-base font-semibold tracking-[0.14em] uppercase text-paper/80">
              {r.name}
            </h2>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="font-display text-6xl text-gold">{r.price}</span>
              <span className="font-mono text-xs text-paper/50">{r.unit}</span>
            </div>
            <p className="mt-4 flex-1 text-sm text-paper/70">{r.note}</p>
            <Link href="/join" className="btn-gold mt-6">Get Started</Link>
          </div>
        ))}
      </div>

      <div className="mt-8 card p-7">
        <h2 className="font-heading text-base font-semibold tracking-[0.14em] uppercase text-gold">
          Personal Coaching
        </h2>
        <p className="mt-2 text-sm text-paper/70">{COACHING_NOTE}</p>
        <Link href="/join" className="btn-ghost mt-5">Ask About Coaching</Link>
      </div>

      <p className="mt-10 font-mono text-xs text-paper/50">
        Walk-ins are welcome during all open hours. Student rate requires a valid
        school ID. Monthly memberships start on your first day.
      </p>
    </section>
  );
}
