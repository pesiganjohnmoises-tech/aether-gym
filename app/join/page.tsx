import type { Metadata } from "next";
import { submitLead } from "@/lib/actions";

export const metadata: Metadata = {
  title: "Join Now",
  description:
    "Join Aether Gym Tagudin — send an inquiry for a student, regular, or walk-in membership, or personal coaching.",
};

// Reads searchParams for the success banner — must render at request time
export const instant = false;

const errorMessages: Record<string, string> = {
  "1": "Please enter your full name.",
  "2": "Please enter a valid contact number.",
  "3": "Please enter a valid email address.",
  "4": "Please choose what you're interested in.",
  "5": "Something went wrong on our end. Please message us on Facebook instead.",
};

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string; error?: string }>;
}) {
  const { submitted, error } = await searchParams;

  return (
    <section className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
      <p className="kicker">Membership</p>
      <h1 className="mt-3 font-display text-5xl uppercase tracking-[0.04em] sm:text-6xl">
        Join <span className="text-gold">Aether</span>
      </h1>
      <p className="mt-5 font-heading text-lg text-paper/70">
        Fill this out and we&apos;ll get back to you within the day.
      </p>

      {submitted ? (
        <div className="card mt-10 p-8 text-center" style={{ borderColor: "var(--color-gold-dim)" }}>
          <h2 className="font-display text-3xl uppercase text-gold">Inquiry Sent!</h2>
          <p className="mt-3 text-paper/80">
            Salamat! We received your inquiry and will contact you within the day.
            See you at the gym.
          </p>
          <a href="/" className="btn-ghost mt-6">Back to Home</a>
        </div>
      ) : (
        <form action={submitLead} className="card mt-10 space-y-5 p-7">
          {error && (
            <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {errorMessages[error] ?? "Please check your details and try again."}
            </p>
          )}

          <div>
            <label htmlFor="name" className="kicker mb-2 block">Full Name *</label>
            <input id="name" name="name" type="text" required maxLength={120}
              placeholder="Juan Dela Cruz" className="field" />
          </div>

          <div>
            <label htmlFor="phone" className="kicker mb-2 block">Mobile Number *</label>
            <input id="phone" name="phone" type="tel" required maxLength={30}
              placeholder="09XX XXX XXXX" className="field" />
          </div>

          <div>
            <label htmlFor="email" className="kicker mb-2 block">Email (optional)</label>
            <input id="email" name="email" type="email" maxLength={120}
              placeholder="you@example.com" className="field" />
          </div>

          <div>
            <label htmlFor="interest" className="kicker mb-2 block">I&apos;m interested in *</label>
            <select id="interest" name="interest" required className="field" defaultValue="">
              <option value="" disabled>Choose one…</option>
              <option value="student">Student Monthly — ₱800/mo</option>
              <option value="regular">Regular Monthly — ₱850/mo</option>
              <option value="walkin">Walk-in — ₱70/session</option>
              <option value="coaching">Personal Coaching</option>
            </select>
          </div>

          <div>
            <label htmlFor="message" className="kicker mb-2 block">Message (optional)</label>
            <textarea id="message" name="message" rows={4} maxLength={1000}
              placeholder="Questions, goals, schedule you prefer…" className="field" />
          </div>

          <button type="submit" className="btn-gold w-full py-4!">
            Send Inquiry
          </button>
        </form>
      )}
    </section>
  );
}
