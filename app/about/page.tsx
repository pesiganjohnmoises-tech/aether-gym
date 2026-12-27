import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/Icon";
import Reveal from "@/components/Reveal";
import { getContent } from "@/lib/content-store";

export const metadata: Metadata = {
  title: "About & Coaches",
  description: "Meet Marvin and Joyce, the personal trainers at Aether Gym Tagudin, and discover a supportive community built for every lifter.",
  alternates: { canonical: "/about" },
};

const values = [
  { icon: "coach", title: "Personalized training", text: "Programs tailored to your goals, fitness level, and lifestyle." },
  { icon: "pulse", title: "Stronger & healthier", text: "Build strength and endurance while moving better every day." },
  { icon: "calendar", title: "Sustainable results", text: "Progress through consistent training, better habits, and the right guidance." },
  { icon: "users", title: "Supportive environment", text: "A friendly, motivating space where you can train with confidence." },
];

function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

export default async function AboutPage() {
  const { coaches, gym } = await getContent();

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/8 py-20 sm:py-28">
        <div className="hero-grid pointer-events-none absolute inset-0" />
        <div className="site-container relative grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="kicker hero-enter">More than a place to lift</p>
            <h1 className="hero-enter hero-enter-delay-1 mt-6 max-w-3xl font-display text-[clamp(3.8rem,8vw,7.5rem)] uppercase leading-[0.9]">This is where<br /><span className="text-gold">you show up.</span></h1>
            <p className="hero-enter hero-enter-delay-2 mt-7 max-w-xl text-lg leading-8 text-paper/60">For your first squat. Your next PR. Your health. Your confidence. Whatever brings you through the door, you belong here.</p>
          </div>
          <div className="hero-enter hero-enter-delay-2 relative mx-auto flex aspect-square w-full max-w-md items-center justify-center border border-gold/20 bg-gold/[0.025]">
            <div className="absolute inset-5 border border-white/5" />
            <Image src="/images/aether-logo.webp" alt="Aether Gym Tagudin" width={500} height={500} sizes="(max-width: 1024px) 90vw, 36vw" className="w-[88%] drop-shadow-2xl" preload />
          </div>
        </div>
      </section>

      <section className="section-pad">
        <div className="site-container grid gap-12 lg:grid-cols-[0.7fr_1.3fr]">
          <Reveal><p className="kicker">Our story</p><h2 className="mt-5 font-display text-5xl uppercase leading-none sm:text-6xl">Iron. Effort.<br /><span className="text-gold">Community.</span></h2></Reveal>
          <Reveal delay={100}>
            <div className="space-y-6 text-lg leading-8 text-paper/60">
              <p>Aether Gym opened in Tagudin, Ilocos Sur with one goal: give our town a proper place to train—no frills, no intimidation, just the tools, guidance, and people that move you forward.</p>
              <p>Whether you&apos;re a student on a budget, a first-timer learning the basics, or someone chasing a personal record, you&apos;ll find equipment that works, coaches who care, and a community that keeps showing up.</p>
              <p className="border-l-2 border-gold pl-6 font-display text-3xl uppercase leading-tight text-paper sm:text-4xl">We keep it simple: <span className="text-gold">train hard, respect everyone, forge your strength.</span></p>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-y border-white/8 bg-ink-soft/60 py-16 sm:py-20">
        <div className="site-container grid gap-px overflow-hidden border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
          {values.map((value, index) => (
            <Reveal key={value.title} delay={index * 80} className="h-full">
              <article className="h-full bg-ink-soft p-7">
                <Icon name={value.icon} className="h-7 w-7 text-gold" />
                <h3 className="mt-6 font-heading text-lg font-semibold uppercase leading-tight tracking-wide">{value.title}</h3>
                <p className="mt-3 text-sm leading-6 text-paper/50">{value.text}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="coaches" className="section-pad scroll-mt-20">
        <div className="site-container">
          <Reveal>
            <p className="kicker">Meet your personal trainers</p>
            <h2 className="section-title">Experience you can trust.<br /><span className="text-gold">Support you can feel.</span></h2>
            <p className="section-copy">{joinNames(coaches.map((coach) => coach.name))} bring practical experience, focused specialties, and a supportive approach to every session.</p>
          </Reveal>

          <div className="mt-14 space-y-8">
            {coaches.map((coach, index) => (
              <Reveal key={`${coach.name}-${index}`}>
                <article className={`group grid overflow-hidden border border-white/10 bg-ink-soft lg:grid-cols-2 ${index % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}>
                  <div className="relative min-h-[520px] overflow-hidden bg-black sm:min-h-[620px]">
                    <Image src={coach.image} alt={`${coach.name}, personal trainer at Aether Gym Tagudin`} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.025]" />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink-soft/85 via-transparent to-transparent" />
                    <div className="absolute left-6 top-6 border border-gold/35 bg-ink/70 px-4 py-2 font-mono text-[9px] uppercase tracking-[0.2em] text-gold backdrop-blur">Aether personal trainer</div>
                  </div>
                  <div className="flex flex-col justify-center p-7 sm:p-12">
                    <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold">Coach {String(index + 1).padStart(2, "0")}</p>
                    <h3 className="mt-3 font-display text-6xl uppercase sm:text-7xl">{coach.name}</h3>
                    <p className="mt-5 max-w-md text-lg leading-8 text-paper/55">{coach.intro}</p>
                    <div className="mt-8 grid max-w-md grid-cols-2 gap-4">
                      <div className="border-l border-gold/40 pl-5"><strong className="font-display text-5xl font-normal text-gold">{coach.gymYears}</strong><p className="mt-1 font-mono text-[9px] uppercase tracking-[0.15em] text-paper/45">Years gym experience</p></div>
                      <div className="border-l border-gold/40 pl-5"><strong className="font-display text-5xl font-normal text-gold">{coach.coachingYears}</strong><p className="mt-1 font-mono text-[9px] uppercase tracking-[0.15em] text-paper/45">Years coaching</p></div>
                    </div>
                    <div className="mt-9">
                      <h4 className="font-mono text-[9px] uppercase tracking-[0.2em] text-paper/40">Specialties</h4>
                      <ul className="mt-4 grid max-w-md gap-3 sm:grid-cols-2">
                        {coach.specialties.map((specialty) => <li key={specialty} className="flex items-center gap-3 border-b border-white/8 pb-3 text-sm uppercase tracking-wide text-paper/70"><Icon name="check" className="h-4 w-4 shrink-0 text-gold" />{specialty}</li>)}
                      </ul>
                    </div>
                    <Link href={`/join?plan=coaching&coach=${coach.name.toLowerCase()}`} className="btn-gold mt-9 self-start">Train with {coach.name}<Icon name="arrow" className="h-4 w-4" /></Link>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section data-hide-messenger className="border-t border-white/8 bg-gold text-ink">
        <div className="site-container flex flex-col gap-8 py-14 sm:py-16 lg:flex-row lg:items-center lg:justify-between">
          <div><p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]">Ready when you are</p><h2 className="mt-3 font-display text-5xl uppercase leading-none sm:text-6xl">Let&apos;s build your game plan.</h2><p className="mt-4 max-w-xl text-ink/70">Send an inquiry and our team will help you choose the right way to start at {gym.location}.</p></div>
          <Link href="/join" className="inline-flex min-h-14 shrink-0 items-center justify-center gap-3 border border-ink bg-ink px-8 py-4 text-sm font-semibold uppercase tracking-[0.14em] text-gold transition-transform hover:-translate-y-1">Get started <Icon name="arrow" /></Link>
        </div>
      </section>
    </>
  );
}
