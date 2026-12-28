import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/Icon";
import Reveal from "@/components/Reveal";
import { getContent } from "@/lib/content-store";
import { joinNames } from "@/lib/content";

export async function generateMetadata(): Promise<Metadata> {
  const { rates, coachingSessions } = await getContent();
  return {
    title: "Rates & Coaching",
    description: `Aether Gym Tagudin rates: ${rates.map((rate) => `${rate.name} ${rate.price}`).join(", ")}, personal coaching from ${coachingSessions[0]?.price ?? ""}.`,
    alternates: { canonical: "/rates" },
  };
}

export default async function RatesPage() {
  const { rates, coachingSessions, coachingPackages, coaches } = await getContent();

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/8 py-14 sm:py-28">
        <div className="hero-grid pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute right-0 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full bg-gold/10 blur-[130px]" />
        <div className="site-container relative">
          <p className="kicker hero-enter">No hidden fees. No sign-up charges.</p>
          <h1 className="hero-enter hero-enter-delay-1 mt-6 max-w-5xl font-display text-[clamp(3.4rem,9vw,8rem)] uppercase leading-[0.88]">Invest in<br /><span className="text-gold">your strongest self.</span></h1>
          <p className="hero-enter hero-enter-delay-2 mt-7 max-w-xl text-lg leading-8 text-paper/60">Start with a single session or build a consistent routine. There&apos;s a straightforward option for every goal and budget.</p>
          <div className="hero-enter hero-enter-delay-3 mt-9 flex flex-wrap gap-3">
            {rates.map((rate) => (
              <div key={rate.value} className="flex items-baseline gap-2.5 border border-white/12 bg-ink-soft/80 px-4 py-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-paper/60">{rate.name}</span>
                <span className="font-display text-2xl leading-none text-gold">{rate.price}</span>
                <span className="text-[11px] text-paper/50">{rate.unit}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-pad">
        <div className="site-container">
          <Reveal><p className="kicker">Open gym membership</p><h2 className="section-title">Simple plans.<br /><span className="text-gold">Full access.</span></h2></Reveal>
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {rates.map((rate, index) => (
              <Reveal key={rate.name} delay={index * 100} className="h-full">
                <article className={`interactive-card card relative flex h-full flex-col overflow-hidden p-7 sm:p-9 ${rate.featured ? "border-gold/50 bg-gold/[0.04]" : ""}`}>
                  {rate.featured && <div className="absolute right-0 top-0 bg-gold px-4 py-2 font-mono text-[9px] font-bold uppercase tracking-[0.15em] text-ink">Best for consistency</div>}
                  <div className="flex h-12 w-12 items-center justify-center border border-gold/30 bg-gold/5 text-gold"><Icon name={rate.value === "walkin" ? "bolt" : rate.value === "student" ? "coach" : "calendar"} /></div>
                  <h3 className="mt-7 font-heading text-xl font-semibold uppercase tracking-[0.08em]">{rate.name}</h3>
                  <div className="mt-5 flex items-end gap-3"><span className="font-display text-7xl leading-none text-gold">{rate.price}</span><span className="pb-2 text-xs text-paper/40">{rate.unit}</span></div>
                  <p className="mt-5 text-sm leading-6 text-paper/50">{rate.note}</p>
                  <ul className="mt-7 mb-9 space-y-4 border-t border-white/8 pt-6">
                    {rate.features.map((feature) => <li key={feature} className="flex items-center gap-3 text-sm text-paper/70"><Icon name="check" className="h-4 w-4 shrink-0 text-gold" />{feature}</li>)}
                  </ul>
                  <Link href={`/join?plan=${rate.value}`} className={`${rate.featured ? "btn-gold" : "btn-ghost"} mt-auto`}>Get started <Icon name="arrow" className="h-4 w-4" /></Link>
                </article>
              </Reveal>
            ))}
          </div>
          <Reveal><p className="mt-6 font-mono text-[11px] leading-6 tracking-[0.04em] text-paper/55">Walk-ins are welcome during open hours. Student rate requires a valid school ID. Monthly memberships start on your first day.</p></Reveal>
        </div>
      </section>

      <section id="coaching-rates" className="section-pad scroll-mt-20 border-y border-white/8 bg-ink-soft/60">
        <div className="site-container">
          <Reveal>
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div><p className="kicker">Personal coaching</p><h2 className="section-title">Expert eyes.<br /><span className="text-gold">Better every session.</span></h2></div>
              <p className="max-w-sm text-base leading-7 text-paper/50">Get a plan, refine your technique, and stay accountable with {joinNames(coaches.map((coach) => coach.name))}.</p>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-5 md:grid-cols-2">
            {coachingSessions.map((session, index) => (
              <Reveal key={session.name} delay={index * 100}>
                <article className="interactive-card card flex h-full flex-col gap-6 p-7 sm:flex-row sm:items-center sm:justify-between sm:p-8">
                  <div><p className="font-mono text-[9px] uppercase tracking-[0.18em] text-gold">{session.name}</p><div className="mt-3 flex items-end gap-3"><span className="font-display text-6xl leading-none">{session.price}</span><span className="pb-1 text-xs text-paper/45">{session.unit}</span></div><p className="mt-4 max-w-sm text-sm leading-6 text-paper/50">{session.note}</p></div>
                  <Link href={`/join?plan=${session.value}`} className="btn-ghost shrink-0">Book a session</Link>
                </article>
              </Reveal>
            ))}
          </div>

          <Reveal><div className="mt-16 flex items-center gap-5"><h3 className="shrink-0 font-display text-3xl uppercase sm:text-4xl">Coaching <span className="text-gold">packages</span></h3><div className="h-px flex-1 bg-gradient-to-r from-gold/40 to-transparent" /></div></Reveal>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {coachingPackages.map((item, index) => (
              <Reveal key={item.sessions} delay={index * 100} className="h-full">
                <article className={`interactive-card relative flex h-full flex-col overflow-hidden border p-7 sm:p-8 ${item.featured ? "border-gold bg-gradient-to-b from-gold/15 to-gold/[0.025] shadow-[0_0_50px_rgba(201,162,90,0.12)]" : "border-white/10 bg-ink"}`}>
                  {item.featured && <span className="absolute right-0 top-0 bg-gold px-4 py-2 font-mono text-[9px] font-bold uppercase tracking-[0.15em] text-ink">★ Best value ★</span>}
                  <p className="font-display text-7xl leading-none text-gold">{item.sessions}</p>
                  <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.2em] text-paper/45">Training sessions</p>
                  <p className="mt-7 font-display text-5xl">{item.price}</p>
                  <p className="mt-2 text-xs text-paper/45">{item.perSession}</p>
                  <div className="mt-6 inline-flex self-start border border-gold/30 bg-gold/5 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.15em] text-gold">{item.savings}</div>
                  <Link href={`/join?plan=${item.value}`} className={`${item.featured ? "btn-gold" : "btn-ghost"} mt-8`}>Choose package <Icon name="arrow" className="h-4 w-4" /></Link>
                </article>
              </Reveal>
            ))}
          </div>

          <Reveal>
            <div className="mt-8 grid gap-px overflow-hidden border border-gold/25 bg-gold/25 sm:grid-cols-3">
              <div className="bg-ink p-6"><Icon name="wallet" className="h-6 w-6 text-gold" /><h4 className="mt-4 font-heading font-semibold uppercase tracking-wide">50% downpayment to start</h4><p className="mt-2 text-sm leading-6 text-paper/45">Secure your coaching package with half the payment upfront.</p></div>
              <div className="bg-ink p-6"><Icon name="coach" className="h-6 w-6 text-gold" /><h4 className="mt-4 font-heading font-semibold uppercase tracking-wide">Student & duo discounts</h4><p className="mt-2 text-sm leading-6 text-paper/45">Special discounts apply to eligible student or duo packages.</p></div>
              <div className="bg-ink p-6"><Icon name="calendar" className="h-6 w-6 text-gold" /><h4 className="mt-4 font-heading font-semibold uppercase tracking-wide">One-month validity</h4><p className="mt-2 text-sm leading-6 text-paper/45">All discounted coaching packages are valid for one month.</p></div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section-pad">
        <div className="site-container max-w-4xl">
          <Reveal className="text-center"><p className="kicker">The original posters</p><h2 className="section-title mx-auto">Every detail.<br /><span className="text-gold">Right here.</span></h2><p className="section-copy mx-auto">Open the original Aether Gym rate posters for a quick visual reference.</p></Reveal>
          <Reveal delay={100}>
            <div className="mt-10 space-y-4">
              <details className="poster-details card overflow-hidden">
                <summary className="flex items-center justify-between gap-4 p-6 font-heading text-lg font-semibold uppercase tracking-wide transition-colors hover:text-gold"><span>Membership rate poster</span><span className="poster-chevron font-display text-3xl font-normal text-gold transition-transform">+</span></summary>
                <div className="border-t border-white/10 bg-black p-4 sm:p-8"><Image src="/images/membership-rates-poster.webp" alt="Aether Gym open gym membership rate poster" width={1054} height={1492} sizes="(max-width: 896px) 100vw, 800px" className="mx-auto h-auto w-full max-w-2xl" /></div>
              </details>
              <details className="poster-details card overflow-hidden">
                <summary className="flex items-center justify-between gap-4 p-6 font-heading text-lg font-semibold uppercase tracking-wide transition-colors hover:text-gold"><span>Coaching rate poster</span><span className="poster-chevron font-display text-3xl font-normal text-gold transition-transform">+</span></summary>
                <div className="border-t border-white/10 bg-black p-4 sm:p-8"><Image src="/images/coaching-rates-poster.webp" alt="Aether Gym personal coaching session and package rates" width={1055} height={1491} sizes="(max-width: 896px) 100vw, 800px" className="mx-auto h-auto w-full max-w-2xl" /></div>
              </details>
            </div>
          </Reveal>
        </div>
      </section>

      <section data-hide-messenger className="border-t border-white/8 bg-gold py-16 text-ink">
        <Reveal className="site-container flex flex-col gap-7 text-center">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]">No pressure. Just possibilities.</p>
          <h2 className="mx-auto max-w-4xl font-display text-5xl uppercase leading-[0.95] sm:text-7xl">Not sure where to start?<br />We&apos;ll help you choose.</h2>
          <Link href="/join" className="mx-auto inline-flex min-h-14 items-center gap-3 border border-ink bg-ink px-8 py-4 text-sm font-semibold uppercase tracking-[0.14em] text-gold transition-transform hover:-translate-y-1">Talk to the team <Icon name="arrow" /></Link>
        </Reveal>
      </section>
    </>
  );
}
