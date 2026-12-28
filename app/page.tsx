import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/Icon";
import OpenStatus from "@/components/OpenStatus";
import PageMotion from "@/components/PageMotion";
import { hoursFor, joinNames } from "@/lib/content";
import { getContent } from "@/lib/content-store";
import { mapEmbedLink, mapSearchLink, telLink } from "@/lib/links";
import { buildGymJsonLd } from "@/lib/structured-data";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://aethergym-tagudin.vercel.app";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

function SectionHeader({
  index,
  label,
  title,
  copy,
  action,
}: {
  index: string;
  label: string;
  title: ReactNode;
  copy?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between" data-reveal>
      <div>
        <p className="section-index">
          <b>{index}</b> // {label}
        </p>
        <h2 className="mt-4 font-display text-[clamp(2.6rem,6vw,5rem)] uppercase leading-[0.92] tracking-[0.01em]">{title}</h2>
      </div>
      {(copy || action) && (
        <div className="max-w-sm md:text-right">
          {copy && <p className="text-sm leading-7 text-paper/50 md:ml-auto">{copy}</p>}
          {action}
        </div>
      )}
    </div>
  );
}

export default async function Home() {
  const content = await getContent();
  const { gym, rates, coachingSessions, coachingPackages, coaches, shakes, testimonials } = content;
  const [walkIn, student, regular] = rates;
  const homeRates = [student, regular, walkIn];
  const trainingHours = hoursFor(gym.schedule);
  const coachingFrom = coachingSessions[0].price;
  const duoSession = coachingSessions[1];
  const packageSavings = Math.max(
    0,
    ...coachingPackages.map((item) => Number(item.savings.replace(/[^\d.]/g, "")) || 0),
  );
  const planList = rates.map((rate) => `${rate.name} ${rate.price}`).join(", ");
  const mapLink = mapSearchLink(gym.address);
  const mapEmbed = mapEmbedLink(gym.address);
  const phoneHref = gym.phone ? telLink(gym.phone) : "";
  const jsonLd = buildGymJsonLd(content, siteUrl);
  const hoursSummary = trainingHours.map((row) => `${row.days}: ${row.time}`).join(" · ");
  const faqs = [
    {
      question: "How much does it cost to join Aether Gym?",
      answer: `${walkIn.name} is ${walkIn.price} ${walkIn.unit}. ${student.name} is ${student.price} ${student.unit} with a valid school ID, and ${regular.name} is ${regular.price} ${regular.unit}. Personal coaching starts at ${coachingFrom} ${coachingSessions[0].unit}. No hidden fees or sign-up charges.`,
    },
    {
      question: "Where is the gym and when is it open?",
      answer: `${gym.address}. Training hours — ${hoursSummary}.`,
    },
    {
      question: "Do I need a membership to work out?",
      answer: `No. Walk-ins are welcome during open hours for ${walkIn.price} ${walkIn.unit}, and monthly memberships give you full gym access every open hour. Pay at the front desk — no sign-up fees.`,
    },
    {
      question: "What if I'm a complete beginner?",
      answer: `You'll fit right in. The floor is built for every level, and our coaches can set you up with a plan. 1-on-1 coaching starts at ${coachingFrom} ${coachingSessions[0].unit}, and duo sessions are ${duoSession.price}.`,
    },
    {
      question: "How do I ask a question or sign up?",
      answer: `Send an inquiry through our Join form, message us on Messenger, or drop by during open hours at ${gym.address}. We usually reply within the day.`,
    },
  ];

  const steps = [
    {
      title: "Send an inquiry",
      detail: "Fill out the quick form and tell us what you're after — open gym, personal coaching, or both. We'll get back to you within the day.",
    },
    {
      title: "Pick your plan",
      detail: `${planList}, or personal coaching from ${coachingFrom} per session. Pay at the front desk.`,
    },
    {
      title: "Start training",
      detail: "Show up during open hours. We'll help you settle in, meet the coaches, and get your first session going.",
    },
  ];

  return (
    <>
      {/* Hero */}
      <section id="home" data-parallax-scope className="relative isolate overflow-hidden border-b border-white/8">
        <div className="arch-grid pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black,transparent_92%)]" />
        <div className="pointer-events-none absolute -right-32 top-0 -z-10 h-[36rem] w-[36rem] rounded-full bg-gold/10 blur-[140px]" />
        <div className="pointer-events-none absolute -left-20 top-10 -z-10 hidden select-none font-display text-[24rem] leading-none text-white/[0.02] lg:block">A</div>

        <div className="site-container relative grid min-h-[calc(100svh-72px)] items-center gap-12 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pb-20 lg:pt-10">
          <div className="relative z-10 max-w-2xl">
            <div className="hero-enter flex flex-wrap items-center gap-4">
              <p className="mono-label text-gold">Est. Tagudin // Ilocos Sur</p>
              <OpenStatus schedule={gym.schedule} className="xl:hidden" />
            </div>
            <h1 className="hero-enter hero-enter-delay-1 mt-6 font-display text-[clamp(4.2rem,8.8vw,8.2rem)] uppercase leading-[0.84] tracking-[0.005em]">
              <span className="sr-only">Aether Gym in Tagudin, Ilocos Sur — </span>
              <span className="block text-paper">Forge</span>
              <span className="block text-stroke-white">Your</span>
              <span className="block text-gold-gradient">Strength.</span>
            </h1>
            <p className="hero-enter hero-enter-delay-2 mt-7 max-w-lg text-lg leading-8 text-paper/60">
              No egos. No shortcuts. Just the equipment, coaching, and community you need to become stronger than yesterday.
            </p>
            <div className="hero-enter hero-enter-delay-3 mt-9 flex flex-wrap gap-3">
              <Link href="/join" className="btn-gold px-7! py-4!">
                Start training <Icon name="arrow" className="h-4 w-4" />
              </Link>
              <Link href="/rates" className="btn-ghost px-7! py-4!">View rates</Link>
            </div>
            <dl className="hero-enter hero-enter-delay-3 mt-12 grid max-w-xl grid-cols-3 border-y border-white/10 py-5">
              <div className="border-r border-white/10 pr-3">
                <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper/60">Walk-in</dt>
                <dd className="mt-1 font-display text-2xl text-paper sm:text-3xl">{walkIn.price}</dd>
              </div>
              <div className="border-r border-white/10 px-3 sm:px-6">
                <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper/60">Student / mo</dt>
                <dd className="mt-1 font-display text-2xl text-paper sm:text-3xl">{student.price}</dd>
              </div>
              <div className="pl-3 sm:pl-6">
                <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper/60">Monthly</dt>
                <dd className="mt-1 font-display text-2xl text-gold sm:text-3xl">{regular.price}</dd>
              </div>
            </dl>
            <a
              href={mapLink}
              target="_blank"
              rel="noreferrer"
              className="hero-enter hero-enter-delay-3 mt-6 inline-flex items-start gap-2.5 text-sm leading-6 text-paper/70 transition-colors hover:text-gold"
            >
              <Icon name="location" className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <span>{gym.address}</span>
              <Icon name="external" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            </a>
          </div>

          <div data-parallax-scope className="hero-enter hero-enter-delay-2 relative mx-auto h-[520px] w-full max-w-[600px] sm:h-[600px] lg:h-[min(680px,72vh)]">
            <div className="absolute inset-x-6 top-6 bottom-0 border border-gold/25" />
            <div className="absolute -right-10 top-16 h-52 w-52 rounded-full bg-gold/15 blur-[90px]" />
            <Image
              src="/images/aether-logo.webp"
              alt=""
              width={500}
              height={500}
              sizes="160px"
              className="absolute -left-2 top-0 z-10 h-32 w-32 opacity-75 sm:h-40 sm:w-40"
            />
            <div className="relative h-full overflow-hidden border border-white/10 bg-ink-soft">
              {/* Stock photo: Pexels #1552249 (Pexels License) */}
              <div data-parallax="6" className="absolute inset-x-0 -top-[6%] h-[112%]">
                <Image
                  src="/images/hero-athlete.webp"
                  alt="Athlete performing a barbell back squat in a dark gym"
                  fill
                  sizes="(max-width: 1024px) 100vw, 46vw"
                  className="object-cover object-center"
                  preload
                />
              </div>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/15 to-transparent" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink/55 via-transparent to-transparent" />
              <div className="absolute right-5 top-5 border border-white/15 bg-ink/55 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-paper/70 backdrop-blur">
                Training floor · Tagudin
              </div>
              <div className="absolute bottom-5 right-5 z-10 max-w-[250px] border-l-2 border-gold bg-ink/85 p-5 shadow-2xl backdrop-blur-md">
                <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-gold">
                  <Icon name="bolt" className="h-4 w-4" /> Personal coaching
                </div>
                <p className="mt-2 font-heading text-xl font-semibold uppercase leading-tight">Your goals.<br />Your game plan.</p>
                <Link href="/about#coaches" className="mt-1 inline-flex items-center gap-2 py-2 text-xs uppercase tracking-[0.15em] text-paper/60 transition-colors hover:text-gold">
                  Meet your coaches <Icon name="arrow" className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-5 hidden sm:block">
          <div className="site-container flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-paper/55">
            <span>Scroll to explore</span>
            <span className="flex items-center gap-3"><span className="h-px w-10 bg-gold/60" />Forged in Tagudin</span>
          </div>
        </div>
      </section>

      {/* Ticker */}
      <div className="overflow-hidden border-y border-gold/30 bg-gold py-3 text-ink" aria-label={gym.motto}>
        <div className="marquee-track">
          {[0, 1].map((group) => (
            <div key={group} className="flex shrink-0 items-center" aria-hidden={group === 1}>
              {["Train hard", "Stay focused", "Be unstoppable", "Forge your strength"].map((item) => (
                <span key={item} className="flex items-center font-display text-xl uppercase tracking-[0.08em] sm:text-2xl">
                  <span className="px-7">{item}</span><span className="text-xl">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* 01 // Why Aether */}
      <section id="why" className="section-pad relative overflow-hidden border-b border-white/8">
        <div className="site-container">
          <SectionHeader
            index="01"
            label="Why Aether"
            title={<>Built for <span className="text-gold">every lifter.</span></>}
            copy="From your very first session to your next personal record, there's a place for you on our training floor."
          />

          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4" data-reveal-group>
            <article
              data-parallax-scope
              className="group relative min-h-[480px] overflow-hidden border border-white/10 bg-ink-soft md:col-span-2 lg:row-span-2 lg:min-h-[640px]"
            >
              <div data-parallax="5" className="absolute inset-x-0 -top-[5%] h-[110%]">
                {/* Stock photo: Pexels #19801353 (Pexels License) */}
                <Image
                  src="/images/dumbbell-rack.webp"
                  alt="Rows of heavy dumbbells on a rack in a dark gym"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </div>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-ink/5" />
              <span className="absolute left-5 top-5 border border-white/15 bg-ink/60 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-paper/70 backdrop-blur">
                01 / Equipment
              </span>
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                <p className="mono-label text-gold">Free weights &amp; racks</p>
                <h3 className="mt-3 font-display text-4xl uppercase leading-[0.92] sm:text-5xl">Pro strength<br />equipment</h3>
                <p className="mt-3 max-w-sm text-sm leading-6 text-paper/65">
                  Dumbbells, barbells, plates, machines, and benches built for progressive overload — from your first rep to your next PR.
                </p>
              </div>
            </article>

            <Link
              href="/rates#coaching-rates"
              className="interactive-card group relative flex flex-col justify-between overflow-hidden border border-white/10 bg-ink-soft p-6 sm:p-7"
            >
              <div className="flex items-start justify-between">
                <span className="flex h-11 w-11 items-center justify-center border border-gold/30 bg-gold/5 text-gold">
                  <Icon name="coach" className="h-5 w-5" />
                </span>
                <span className="font-mono text-[10px] tracking-[0.18em] text-paper/45">02</span>
              </div>
              <div className="mt-8">
                <h3 className="font-heading text-xl font-semibold uppercase tracking-wide">Personal coaching</h3>
                <p className="mt-2 text-sm leading-6 text-paper/55">1-on-1 guidance and programs shaped around your goals — from {coachingFrom}/session.</p>
                <span className="mt-4 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-gold">
                  Explore coaching <Icon name="arrow" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>

            <article className="relative flex flex-col justify-between overflow-hidden border border-white/10 bg-ink-soft p-6 sm:p-7">
              <div className="flex items-start justify-between">
                <span className="flex h-11 w-11 items-center justify-center border border-gold/30 bg-gold/5 text-gold">
                  <Icon name="users" className="h-5 w-5" />
                </span>
                <span className="font-mono text-[10px] tracking-[0.18em] text-paper/45">03</span>
              </div>
              <div className="mt-8">
                <h3 className="font-heading text-xl font-semibold uppercase tracking-wide">Real community</h3>
                <p className="mt-2 text-sm leading-6 text-paper/55">A friendly, no-ego space where every lifter belongs — students, first-timers, and regulars alike.</p>
              </div>
            </article>

            <Link
              href="/rates"
              className="interactive-card group relative flex flex-col justify-between overflow-hidden border border-white/10 bg-ink-soft p-6 sm:p-7 md:col-span-2"
            >
              <div className="flex items-start justify-between">
                <span className="flex h-11 w-11 items-center justify-center border border-gold/30 bg-gold/5 text-gold">
                  <Icon name="wallet" className="h-5 w-5" />
                </span>
                <span className="font-mono text-[10px] tracking-[0.18em] text-paper/45">04</span>
              </div>
              <div className="mt-6">
                <h3 className="font-heading text-xl font-semibold uppercase tracking-wide">Honest pricing</h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-paper/55">No hidden fees. No sign-up charges. Pick the plan that matches your routine.</p>
              </div>
              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper/60">Walk-in</p>
                  <p className="mt-1 font-display text-2xl text-paper">{walkIn.price}</p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper/60">Student / mo</p>
                  <p className="mt-1 font-display text-2xl text-paper">{student.price}</p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper/60">Monthly</p>
                  <p className="mt-1 font-display text-2xl text-gold">{regular.price}</p>
                </div>
              </div>
            </Link>

            <article className="relative flex flex-col justify-between overflow-hidden border border-white/10 bg-ink-soft p-6 sm:p-7 md:col-span-1 lg:col-span-2">
              <div className="flex items-start justify-between">
                <span className="flex h-11 w-11 items-center justify-center border border-gold/30 bg-gold/5 text-gold">
                  <Icon name="pulse" className="h-5 w-5" />
                </span>
                <span className="font-mono text-[10px] tracking-[0.18em] text-paper/45">05</span>
              </div>
              <div className="mt-8">
                <h3 className="font-heading text-xl font-semibold uppercase tracking-wide">Cardio &amp; conditioning</h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-paper/55">Warm up, build endurance, or finish strong with cardio and functional conditioning stations.</p>
              </div>
            </article>

            <article className="relative flex flex-col justify-between overflow-hidden border border-white/10 bg-ink-soft p-6 sm:p-7 md:col-span-1 lg:col-span-2">
              <div className="flex items-start justify-between">
                <span className="flex h-11 w-11 items-center justify-center border border-gold/30 bg-gold/5 text-gold">
                  <Icon name="machine" className="h-5 w-5" />
                </span>
                <span className="font-mono text-[10px] tracking-[0.18em] text-paper/45">06</span>
              </div>
              <div className="mt-8">
                <h3 className="font-heading text-xl font-semibold uppercase tracking-wide">Training machines</h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-paper/55">Cable and station equipment for focused, controlled training — plus cold shakes at the fuel bar.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 02 // How to start */}
      <section className="section-pad relative border-b border-white/8 bg-ink-soft/40">
        <div className="site-container grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div data-parallax-scope className="relative">
            <div className="relative min-h-[420px] overflow-hidden border border-white/10 bg-ink-soft lg:min-h-[560px]">
              <div data-parallax="5" className="absolute inset-x-0 -top-[5%] h-[110%]">
                {/* Stock photo: Pexels #11058382 (Pexels License) */}
                <Image
                  src="/images/plates-bw.webp"
                  alt="Black and white photo of weight plates stacked on gym racks"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
              </div>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/25 to-transparent" />
              <span className="absolute left-5 top-5 border border-white/15 bg-ink/60 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-paper/70 backdrop-blur">
                Aether floor // Tagudin
              </span>
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                <p className="mono-label text-gold">Iron. Effort. Community.</p>
                <p className="mt-3 font-display text-3xl uppercase leading-none sm:text-4xl">
                  Everything you need<br /><span className="text-gold-gradient">to start strong.</span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-center">
            <p className="section-index" data-reveal><b>02</b> // How to start</p>
            <h2 className="mt-4 font-display text-[clamp(2.6rem,5vw,4.4rem)] uppercase leading-[0.92]" data-reveal>
              From inquiry to <span className="text-gold">first rep.</span>
            </h2>
            <ol className="mt-8 border-t border-white/10">
              {steps.map((step, index) => (
                <li key={step.title} data-reveal className="grid grid-cols-[auto_1fr] gap-5 border-b border-white/10 py-6 sm:gap-8">
                  <span className="font-display text-4xl leading-none text-gold/80 sm:text-5xl">0{index + 1}</span>
                  <div>
                    <h3 className="font-heading text-lg font-semibold uppercase tracking-[0.08em] sm:text-xl">{step.title}</h3>
                    <p className="mt-2 max-w-lg text-sm leading-7 text-paper/55">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-8 flex flex-wrap items-center gap-4" data-reveal>
              <Link href="/join" className="btn-gold px-7! py-4!">
                Send an inquiry <Icon name="arrow" className="h-4 w-4" />
              </Link>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-paper/60">No pressure. No commitment.</span>
            </div>
          </div>
        </div>
      </section>

      {/* 03 // Rates */}
      <section id="rates" className="section-pad relative scroll-mt-20 overflow-hidden border-b border-white/8">
        <div className="pointer-events-none absolute right-0 top-0 select-none font-display text-[18rem] leading-none text-white/[0.02]">₱</div>
        <div className="site-container relative">
          <SectionHeader
            index="03"
            label="Rates"
            title={<>Simple rates.<br /><span className="text-gold">Serious results.</span></>}
            copy="Straightforward pricing with no hidden fees or sign-up charges."
            action={
              <Link href="/rates" className="mt-2 inline-flex items-center gap-2 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-gold transition-colors hover:text-gold-light">
                View all rates &amp; coaching <Icon name="arrow" className="h-3.5 w-3.5" />
              </Link>
            }
          />

          <div className="mt-12 grid gap-5 md:grid-cols-3" data-reveal-group>
            {homeRates.map((rate) => (
              <article
                key={rate.name}
                className={`interactive-card relative flex h-full flex-col overflow-hidden border p-7 sm:p-8 ${
                  rate.featured ? "border-gold/60 bg-gradient-to-b from-gold/[0.12] to-gold/[0.02]" : "border-white/10 bg-ink-soft"
                }`}
              >
                {rate.featured && (
                  <span className="absolute right-0 top-0 bg-gold px-4 py-2 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-ink">Most popular</span>
                )}
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-paper/50">{rate.name}</p>
                <div className="mt-6 flex items-end gap-3">
                  <span className="font-display text-7xl leading-none text-gold-gradient">{rate.price}</span>
                  <span className="pb-2 text-xs text-paper/60">{rate.unit}</span>
                </div>
                <p className="mt-5 text-sm leading-6 text-paper/55">{rate.note}</p>
                <ul className="mt-6 mb-8 space-y-3 border-t border-white/10 pt-6">
                  {rate.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-3 text-sm text-paper/70">
                      <Icon name="check" className="h-4 w-4 shrink-0 text-gold" />{feature}
                    </li>
                  ))}
                </ul>
                <Link href={`/join?plan=${rate.value}`} className={`${rate.featured ? "btn-gold" : "btn-ghost"} mt-auto`}>
                  Choose {rate.name} <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </article>
            ))}
          </div>

          <div
            data-reveal
            className="mt-6 flex flex-col gap-6 border border-gold/30 bg-gradient-to-r from-gold/[0.12] via-gold/[0.04] to-transparent p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="flex items-start gap-5">
              <div className="hidden h-14 w-14 shrink-0 items-center justify-center border border-gold/35 text-gold sm:flex">
                <Icon name="coach" className="h-7 w-7" />
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">Personal coaching</p>
                <h3 className="mt-1 font-display text-3xl uppercase leading-none sm:text-4xl">
                  1-on-1 from <span className="text-gold">{coachingFrom}</span>/session
                </h3>
                <p className="mt-2 max-w-xl text-sm leading-6 text-paper/55">
                  Duo sessions {duoSession.price} · {coachingPackages.map((item) => item.sessions).join(", ")}-session packages available
                  {packageSavings > 0 ? ` — save up to ₱${packageSavings.toLocaleString("en-US")}` : ""}.
                </p>
              </div>
            </div>
            <Link href="/rates#coaching-rates" className="btn-gold shrink-0">
              Explore coaching <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>

          <p className="mt-5 font-mono text-[11px] leading-6 tracking-[0.04em] text-paper/55" data-reveal>
            Walk-ins are welcome during open hours. Student rate requires a valid school ID. Monthly memberships start on your first day.
          </p>
        </div>
      </section>

      {/* 04 // Coaches */}
      <section id="coaches" className="section-pad scroll-mt-20 border-b border-white/8 bg-ink-soft/40">
        <div className="site-container">
          <SectionHeader
            index="04"
            label="Coaches"
            title={<>Train with people<br /><span className="text-gold">who care.</span></>}
            copy={`${joinNames(coaches.map((coach) => coach.name))} bring practical experience and a supportive approach to every session.`}
            action={
              <Link href="/about#coaches" className="mt-2 inline-flex items-center gap-2 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-gold transition-colors hover:text-gold-light">
                Meet your coaches <Icon name="arrow" className="h-3.5 w-3.5" />
              </Link>
            }
          />

          <div className="mt-12 grid gap-6 lg:grid-cols-2" data-reveal-group>
            {coaches.map((coach, index) => (
              <article key={coach.name} className={`group flex flex-col overflow-hidden border border-white/10 bg-ink sm:flex-row ${coaches.length % 2 === 1 && index === coaches.length - 1 ? "lg:col-span-2 lg:mx-auto lg:w-[calc(50%_-_0.75rem)]" : ""}`}>
                <div className="relative min-h-[360px] overflow-hidden bg-black sm:min-h-[460px] sm:w-[46%] sm:shrink-0">
                  <Image
                    src={coach.image}
                    alt={`${coach.name}, Aether Gym personal trainer`}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 46vw, 25vw"
                    className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:to-ink/30" />
                  <span className="absolute left-4 top-4 border border-gold/40 bg-ink/75 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-gold backdrop-blur">
                    Coach {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold">Personal trainer</p>
                  <h3 className="mt-1 font-display text-5xl uppercase leading-none">{coach.name}</h3>
                  <p className="mt-4 text-sm leading-6 text-paper/55">{coach.intro}</p>
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <div className="border border-white/10 p-3">
                      <strong className="font-display text-3xl font-normal text-gold">{coach.gymYears}</strong>
                      <span className="ml-2 text-[10px] uppercase tracking-wider text-paper/45">Years in gym</span>
                    </div>
                    <div className="border border-white/10 p-3">
                      <strong className="font-display text-3xl font-normal text-gold">{coach.coachingYears}</strong>
                      <span className="ml-2 text-[10px] uppercase tracking-wider text-paper/45">Years coaching</span>
                    </div>
                  </div>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {coach.specialties.map((specialty) => (
                      <li key={specialty} className="border border-white/10 px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-paper/60">{specialty}</li>
                    ))}
                  </ul>
                  <Link href={`/join?plan=coaching&coach=${coach.name.toLowerCase()}`} className="mt-auto inline-flex items-center gap-2 pt-6 text-xs font-semibold uppercase tracking-[0.15em] text-gold">
                    Train with {coach.name} <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 05 // Fuel station */}
      <section id="shakes" className="section-pad scroll-mt-20 border-b border-white/8 bg-ink">
        <div className="site-container">
          <SectionHeader
            index="05"
            label="Fuel station"
            title={<>Fuel your gains.<br /><span className="text-gold">One shake at a time.</span></>}
            copy="Refuel after the work is done. Five flavors, serious protein, and something for every kind of craving."
          />

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5" data-reveal-group>
            {shakes.map((shake) => (
              <article key={shake.name} className="interactive-card group flex h-full flex-col overflow-hidden border border-white/10 bg-ink-soft">
                <div className="relative h-56 overflow-hidden bg-[#f6f4ef]">
                  <Image
                    src={shake.image}
                    alt={`${shake.name} protein shake`}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 20vw"
                    className="object-contain p-3 transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute right-3 top-3 bg-ink px-3 py-1.5 font-display text-xl text-gold shadow-lg">{shake.price}</span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="min-h-12 font-heading text-lg font-semibold uppercase leading-tight">{shake.name}</h3>
                  <div className="mt-4 flex items-baseline gap-2 border-y border-gold/20 py-3">
                    <strong className="font-display text-3xl font-normal text-gold">{shake.protein}</strong>
                    <span className="font-mono text-[9px] uppercase tracking-wider text-paper/45">Protein</span>
                  </div>
                  <dl className="mt-4 grid grid-cols-3 gap-1 font-mono text-[10px] uppercase text-paper/55">
                    <div><dt>Carbs</dt><dd className="mt-1 text-[11px] text-paper/80">{shake.carbs}</dd></div>
                    <div><dt>Fat</dt><dd className="mt-1 text-[11px] text-paper/80">{shake.fat}</dd></div>
                    <div><dt>Energy</dt><dd className="mt-1 text-[11px] text-paper/80">{shake.calories}</dd></div>
                  </dl>
                </div>
              </article>
            ))}
          </div>

          <div data-reveal>
            <p className="mt-6 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-paper/55">
              Available at the gym · Nutritional values from the Aether shake menu
            </p>
            <details className="poster-details mx-auto mt-6 max-w-3xl border border-white/10 bg-ink-soft">
              <summary className="flex items-center justify-between gap-4 p-5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors hover:text-gold">
                <span>View the complete protein menu</span>
                <span className="poster-chevron font-display text-2xl font-normal text-gold transition-transform">+</span>
              </summary>
              <div className="border-t border-white/10 bg-white p-3 sm:p-6">
                <Image
                  src="/images/protein-menu-poster.webp"
                  alt="Complete Aether Gym protein shake menu with ingredients, nutrition, and prices"
                  width={1055}
                  height={1491}
                  sizes="(max-width: 768px) 100vw, 720px"
                  className="mx-auto h-auto w-full max-w-xl"
                />
              </div>
            </details>
          </div>
        </div>
      </section>

      {/* 06 // Community */}
      <section className="section-pad border-b border-white/8">
        <div className="site-container">
          <SectionHeader
            index="06"
            label="The community"
            title={<>Good energy.<br /><span className="text-gold">Great company.</span></>}
            copy="The best gym in town is the one that keeps you coming back. Here's what members say."
          />
          <div className="mt-12 grid gap-5 md:grid-cols-3" data-reveal-group>
            {testimonials.map((testimonial) => (
              <figure key={`${testimonial.name}-${testimonial.quote}`} className="interactive-card card flex h-full flex-col p-7 sm:p-8">
                <span className="font-display text-6xl leading-none text-gold/40">&ldquo;</span>
                <blockquote className="mt-2 flex-1 text-lg leading-8 text-paper/75">{testimonial.quote}</blockquote>
                <figcaption className="mt-7 border-t border-white/10 pt-5 font-mono text-[9px] uppercase tracking-[0.18em] text-gold">{testimonial.name}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 07 // FAQ */}
      <section id="faq" className="section-pad scroll-mt-20 border-b border-white/8">
        <div className="site-container">
          <SectionHeader
            index="07"
            label="FAQ"
            title={<>Questions?<br /><span className="text-gold">Answered.</span></>}
            copy="Straight answers before you step on the floor. Still unsure? Message us — we usually reply within the day."
          />
          <div className="mt-12 grid gap-4 lg:grid-cols-2" data-reveal-group>
            {faqs.map((faq) => (
              <details key={faq.question} className="poster-details h-fit border border-white/10 bg-ink-soft">
                <summary className="flex items-center justify-between gap-5 p-6 font-heading text-base font-semibold uppercase leading-snug tracking-wide transition-colors hover:text-gold sm:text-lg">
                  <span>{faq.question}</span>
                  <span className="poster-chevron font-display text-2xl font-normal leading-none text-gold transition-transform">+</span>
                </summary>
                <p className="border-t border-white/10 p-6 text-sm leading-7 text-paper/65">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 08 // Visit */}
      <section id="contact" data-hide-messenger className="scroll-mt-20 border-b border-white/8 bg-ink-soft/40">
        <div className="site-container grid gap-12 py-20 lg:grid-cols-[0.85fr_1.15fr] lg:items-stretch lg:py-28">
          <div>
            <p className="section-index" data-reveal><b>08</b> // Visit</p>
            <h2 className="mt-4 font-display text-[clamp(2.6rem,5vw,4.6rem)] uppercase leading-[0.92]" data-reveal>
              Come find<br /><span className="text-gold">your strength.</span>
            </h2>
            <div className="mt-8 space-y-5" data-reveal>
              <a
                href={mapLink}
                target="_blank"
                rel="noreferrer"
                className="group flex max-w-md gap-4"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-gold/25 text-gold"><Icon name="location" /></span>
                <span>
                  <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-paper/60">Visit the gym</span>
                  <span className="mt-1 block text-paper/75 transition-colors group-hover:text-gold">{gym.address}</span>
                </span>
              </a>
              <a href={`mailto:${gym.email}`} className="group flex max-w-md gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-gold/25 text-gold"><Icon name="mail" /></span>
                <span>
                  <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-paper/60">Email us</span>
                  <span className="mt-1 block break-all text-paper/75 transition-colors group-hover:text-gold">{gym.email}</span>
                </span>
              </a>
              {gym.phone && (
                <a href={phoneHref} className="group flex max-w-md gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-gold/25 text-gold"><Icon name="phone" /></span>
                  <span>
                    <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-paper/50">Call or text</span>
                    <span className="mt-1 block text-paper/75 transition-colors group-hover:text-gold">{gym.phone}</span>
                  </span>
                </a>
              )}
            </div>
            <div className="mt-8" data-reveal>
              <a href={gym.messenger} target="_blank" rel="noreferrer" className="btn-gold px-7! py-4!">
                <Icon name="messenger" className="h-4 w-4" /> Message us on Messenger
              </a>
            </div>
            <h3 className="mt-10 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
              <Icon name="clock" className="h-4 w-4" /> Training hours
            </h3>
            <ul className="mt-4 max-w-md space-y-3 text-sm">
              {trainingHours.map((row) => (
                <li key={row.days} className="flex justify-between gap-5 border-b border-white/8 pb-3 text-paper/50">
                  <span>{row.days}</span><span className="text-right text-paper/80">{row.time}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6" data-reveal>
              <OpenStatus schedule={gym.schedule} />
            </div>
          </div>

          <div data-reveal className="min-h-[380px]">
            <div className="relative h-full min-h-[380px] overflow-hidden border border-white/10 bg-black p-2">
              <iframe
                title="Map showing Aether Gym Tagudin"
                src={mapEmbed}
                className="map-frame h-full min-h-[364px] w-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <a
                href={mapLink}
                target="_blank"
                rel="noreferrer"
                className="absolute right-5 bottom-5 flex items-center gap-2 bg-gold px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink shadow-xl transition-colors hover:bg-gold-light"
              >
                Get directions <Icon name="external" className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative overflow-hidden py-24 text-center sm:py-32">
        <div className="arch-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(60%_60%_at_50%_50%,black,transparent)]" />
        <Image
          src="/images/aether-logo.webp"
          alt=""
          width={500}
          height={500}
          sizes="420px"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 opacity-[0.04]"
        />
        <div className="site-container relative">
          <p className="section-index justify-center" data-reveal><b>09</b> // Join</p>
          <h2 className="mx-auto mt-6 max-w-4xl font-display text-[clamp(3.2rem,8vw,7rem)] uppercase leading-[0.92]" data-reveal>
            Your first rep<br /><span className="text-gold-gradient">starts today.</span>
          </h2>
          <p className="mx-auto mt-6 max-w-lg text-lg leading-8 text-paper/55" data-reveal>
            Tell us your goal. We&apos;ll help you find the right membership or coaching plan.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3" data-reveal>
            <Link href="/join" className="btn-gold px-9! py-4!">
              Join Aether Gym <Icon name="arrow" className="h-4 w-4" />
            </Link>
            <Link href="/rates" className="btn-ghost px-9! py-4!">View rates</Link>
          </div>
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <PageMotion />
    </>
  );
}
