import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description:
    "About Aether Gym Tagudin — our story, our equipment, and the community behind Tagudin's strength training hub.",
};

// TODO: replace with real photos and coach names when provided
export default function AboutPage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6">
      <p className="kicker">Our Story</p>
      <h1 className="mt-3 font-display text-5xl uppercase tracking-[0.04em] sm:text-6xl">
        About <span className="text-gold">Aether Gym</span>
      </h1>

      <div className="mt-8 space-y-5 text-paper/75 leading-relaxed">
        <p>
          Aether Gym opened in Tagudin, Ilocos Sur with one goal: give our town a
          proper place to train — no frills, no intimidation, just iron, effort,
          and people who push each other forward.
        </p>
        <p>
          Whether you&apos;re a student on a budget, a first-timer learning your
          first squat, or someone chasing a PR, you&apos;ll find equipment that
          works, coaches who care, and a community that shows up.
        </p>
        <p className="font-mono text-sm text-gold-dim">
          We keep it simple: train hard, respect everyone, forge your strength.
        </p>
      </div>

      {/* TODO: photo gallery — placeholders for now */}
      <div className="mt-12 grid gap-4 sm:grid-cols-3">
        {["Free weights", "Cardio zone", "Training floor"].map((label) => (
          <div key={label} className="card flex h-40 items-center justify-center">
            <span className="kicker text-gold-dim!">{label} · photo soon</span>
          </div>
        ))}
      </div>

      <div className="mt-14">
        <h2 className="font-display text-3xl uppercase tracking-[0.04em]">
          Coaching <span className="text-gold">Staff</span>
        </h2>
        <p className="mt-4 text-paper/70">
          Our coaching team offers personal training and program design. Names,
          bios, and photos will be posted here soon.
        </p>
        <div className="mt-6">
          <Link href="/join" className="btn-gold">Ask About Coaching</Link>
        </div>
      </div>
    </section>
  );
}
