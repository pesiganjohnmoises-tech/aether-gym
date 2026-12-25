import Link from "next/link";
import { GYM, RATES, AMENITIES, TESTIMONIALS, COACHING_NOTE } from "@/lib/content";

export default function Home() {
  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 50% at 50% 0%, rgba(212,175,106,0.10), transparent 70%)",
          }}
        />
        <div className="relative mx-auto flex max-w-6xl flex-col items-center px-4 py-28 text-center sm:px-6 sm:py-36">
          <p className="kicker">{GYM.location}</p>
          <h1 className="mt-6 font-display text-6xl uppercase leading-[0.95] tracking-[0.04em] sm:text-8xl">
            Aether <span className="text-gold">Gym</span>
          </h1>
          <p className="mt-6 max-w-xl font-heading text-lg text-paper/70 sm:text-xl">
            {GYM.tagline}. {GYM.location}&apos;s strength training community —
            student rates, walk-ins, and coaching that fits your goals.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link href="/join" className="btn-gold">Join Now</Link>
            <Link href="/rates" className="btn-ghost">See Rates</Link>
          </div>
          <p className="mt-6 font-mono text-xs text-paper/50">
            Student ₱800/mo · Regular ₱850/mo · Walk-in ₱70
          </p>
        </div>
      </section>

      <div className="hairline mx-auto max-w-6xl" />

      {/* WHY US */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <p className="kicker">Why Aether</p>
        <h2 className="mt-3 font-display text-4xl uppercase tracking-[0.04em] sm:text-5xl">
          Built for <span className="text-gold">every lifter</span>
        </h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {AMENITIES.map((a) => (
            <div key={a.title} className="card p-6">
              <h3 className="font-heading text-lg font-semibold tracking-wide text-gold">
                {a.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-paper/70">{a.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* RATES */}
      <section className="border-y border-line bg-ink-soft">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <p className="kicker">Membership</p>
          <h2 className="mt-3 font-display text-4xl uppercase tracking-[0.04em] sm:text-5xl">
            Simple <span className="text-gold">rates</span>
          </h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {RATES.map((r) => (
              <div
                key={r.name}
                className="card flex flex-col p-6"
                style={r.featured ? { borderColor: "var(--color-gold-dim)" } : undefined}
              >
                <h3 className="font-heading text-base font-semibold tracking-[0.14em] uppercase text-paper/80">
                  {r.name}
                </h3>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="font-display text-5xl text-gold">{r.price}</span>
                  <span className="font-mono text-xs text-paper/50">{r.unit}</span>
                </div>
                <p className="mt-4 flex-1 text-sm text-paper/70">{r.note}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 card p-6">
            <h3 className="font-heading text-base font-semibold tracking-[0.14em] uppercase text-gold">
              Personal Coaching
            </h3>
            <p className="mt-2 text-sm text-paper/70">{COACHING_NOTE}</p>
          </div>
          <div className="mt-8 text-center">
            <Link href="/rates" className="btn-ghost">Full Rate Details</Link>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <p className="kicker">Community</p>
        <h2 className="mt-3 font-display text-4xl uppercase tracking-[0.04em] sm:text-5xl">
          What members <span className="text-gold">say</span>
        </h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <figure key={i} className="card p-6">
              <blockquote className="text-sm leading-relaxed text-paper/80">
                &ldquo;{t.quote}&rdquo;
              </blockquote>
              <figcaption className="kicker mt-4 text-gold-dim!">{t.name}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* LOCATION + HOURS + CONTACT */}
      <section id="contact" className="border-t border-line bg-ink-soft scroll-mt-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 md:grid-cols-2">
          <div>
            <p className="kicker">Visit Us</p>
            <h2 className="mt-3 font-display text-4xl uppercase tracking-[0.04em] sm:text-5xl">
              Find the <span className="text-gold">gym</span>
            </h2>
            <p className="mt-6 text-paper/70">{GYM.address}</p>
            <p className="mt-2 text-paper/70">{GYM.phone}</p>

            <h3 className="mt-8 font-heading text-sm font-semibold tracking-[0.2em] uppercase text-gold">
              Hours
            </h3>
            <ul className="mt-3 space-y-2 font-mono text-sm text-paper/70">
              {GYM.hours.map((h) => (
                <li key={h.days} className="flex justify-between gap-6 border-b border-line pb-2">
                  <span>{h.days}</span>
                  <span className="text-paper/90">{h.time}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="card overflow-hidden">
            <iframe
              title="Aether Gym location map"
              src="https://www.google.com/maps?q=Tagudin,Ilocos+Sur,Philippines&output=embed"
              className="h-80 w-full md:h-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-6xl px-4 py-24 text-center sm:px-6">
        <h2 className="font-display text-5xl uppercase tracking-[0.04em] sm:text-6xl">
          Ready to <span className="text-gold">forge</span> your strength?
        </h2>
        <p className="mx-auto mt-5 max-w-md font-heading text-lg text-paper/70">
          Send us an inquiry today — we&apos;ll reply within the day.
        </p>
        <div className="mt-10">
          <Link href="/join" className="btn-gold px-10! py-4! text-base!">
            Join Now
          </Link>
        </div>
      </section>
    </>
  );
}
