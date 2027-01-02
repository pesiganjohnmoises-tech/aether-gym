import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/Icon";
import { getContent } from "@/lib/content-store";
import { joinNames } from "@/lib/content";

export const metadata: Metadata = {
  title: "About & Coaches",
  description: "Meet the personal trainers at Aether Gym Tagudin — practical experience, focused specialties, and a supportive community built for every lifter.",
  alternates: { canonical: "/about" },
};

const values = [
  { title: "Personalized training", text: "Programs tailored to your goals, fitness level, and lifestyle." },
  { title: "Stronger & healthier", text: "Build strength and endurance while moving better every day." },
  { title: "Sustainable results", text: "Progress through consistent training, better habits, and the right guidance." },
  { title: "Supportive environment", text: "A friendly, motivating space where you can train with confidence." },
];

export default async function AboutPage() {
  const { coaches, gym } = await getContent();

  return (
    <>
      {/* Opening: real coaches, no logo placeholder */}
      <section data-hide-messenger className="border-b border-white/10">
        <div className="site-container grid grid-cols-1 gap-10 py-12 sm:py-16 lg:grid-cols-[1fr_0.95fr] lg:items-center lg:gap-14 lg:py-20">
          <div>
            <h1 className="font-display text-[clamp(2.9rem,7.4vw,6.7rem)] uppercase leading-[0.9] tracking-[0.005em]">
              This is where
              <br />
              <span className="text-gold">you show up.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-paper/70">
              For your first squat. Your next PR. Your health. Your confidence. Whatever brings you through the door,
              you belong here.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/join" className="btn-gold px-7! py-4!">
                Start training
                <Icon name="arrow" className="h-4 w-4" />
              </Link>
              <a href="#coaches" className="btn-ghost px-7! py-4!">
                Meet the coaches
              </a>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {coaches.slice(0, 3).map((coach, index) => (
              <figure key={coach.name} className="min-w-0">
                <div className="relative aspect-[3/4] overflow-hidden bg-ink-soft">
                  <Image
                    src={coach.image}
                    alt={`${coach.name}, Aether Gym coach`}
                    fill
                    sizes="(max-width: 1024px) 30vw, 16vw"
                    className="object-cover object-top"
                    preload={index === 0}
                  />
                </div>
                <figcaption className="mt-2 text-sm font-medium text-paper/75">{coach.name}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Story */}
      <section className="section-pad border-b border-white/10">
        <div className="site-container grid grid-cols-1 gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
          <h2 className="font-display text-5xl uppercase leading-[0.95] sm:text-6xl">
            Iron. Effort.
            <br />
            <span className="text-gold">Community.</span>
          </h2>
          <div className="space-y-6 text-[17px] leading-8 text-paper/70">
            <p>
              Aether Gym opened in Tagudin, Ilocos Sur with one goal: give our town a proper place to train — no
              frills, no intimidation, just the tools, guidance, and people that move you forward.
            </p>
            <p>
              Whether you&apos;re a student on a budget, a first-timer learning the basics, or someone chasing a
              personal record, you&apos;ll find equipment that works, coaches who care, and a community that keeps
              showing up.
            </p>
            <p className="max-w-2xl border-l-2 border-gold pl-5 font-display text-3xl uppercase leading-[1.05] text-paper sm:text-4xl">
              We keep it simple: <span className="text-gold">train hard, respect everyone, forge your strength.</span>
            </p>
          </div>
        </div>
      </section>

      {/* How we train (chalk band) */}
      <section className="section-pad border-b border-ink/10 bg-chalk text-ink">
        <div className="site-container grid grid-cols-1 gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
          <div>
            <h2 className="font-display text-5xl uppercase leading-[0.95] text-ink sm:text-6xl">
              How we
              <br />
              <span className="text-gold-deep">train.</span>
            </h2>
            <p className="mt-5 max-w-md text-[17px] leading-8 text-ink/65">
              The same approach for a first session or a personal best.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-x-10 sm:grid-cols-2">
            {values.map((value) => (
              <article key={value.title} className="border-t border-ink/15 py-6">
                <h3 className="text-lg font-semibold text-ink">{value.title}</h3>
                <p className="mt-2 text-[15px] leading-7 text-ink/65">{value.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Coaches */}
      <section id="coaches" className="section-pad scroll-mt-20 border-b border-white/10 bg-ink">
        <div className="site-container">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_0.8fr] lg:items-end lg:gap-16">
            <h2 className="section-title">
              Coaches you
              <br />
              <span className="text-gold">can trust.</span>
            </h2>
            <p className="max-w-md text-[17px] leading-8 text-paper/65 lg:justify-self-end">
              {joinNames(coaches.map((coach) => coach.name))} bring practical experience, focused specialties, and a
              supportive approach to every session.
            </p>
          </div>

          <div className="mt-12 space-y-12 lg:mt-16 lg:space-y-16">
            {coaches.map((coach, index) => (
              <article
                id={`coach-${coach.name.toLowerCase()}`}
                key={`${coach.name}-${index}`}
                className="grid grid-cols-1 scroll-mt-28 gap-6 md:grid-cols-2 md:items-center md:gap-10 lg:gap-14"
              >
                <div
                  className={`relative aspect-[4/3] w-full overflow-hidden bg-ink-soft md:aspect-[4/5] md:max-w-[420px] md:justify-self-center ${
                    index % 2 ? "md:order-2" : ""
                  }`}
                >
                  <Image
                    src={coach.image}
                    alt={`${coach.name}, personal trainer at Aether Gym Tagudin`}
                    fill
                    sizes="(max-width: 767px) 100vw, (max-width: 1024px) 42vw, 400px"
                    className="object-cover object-top"
                  />
                </div>

                <div className="w-full max-w-xl md:justify-self-center">
                  <h3 className="font-display text-6xl uppercase leading-none sm:text-7xl">{coach.name}</h3>
                  <p className="mt-5 max-w-xl text-lg leading-8 text-paper/70">{coach.intro}</p>

                  <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/10 pt-5">
                    <p className="text-[15px] text-paper/65">
                      <span className="font-display text-3xl leading-none text-gold">{coach.gymYears}</span>
                      <span className="ml-1.5">years in the gym</span>
                    </p>
                    <p className="text-[15px] text-paper/65">
                      <span className="font-display text-3xl leading-none text-gold">{coach.coachingYears}</span>
                      <span className="ml-1.5">years coaching</span>
                    </p>
                  </div>

                  <ul className="mt-5 flex flex-wrap gap-2">
                    {coach.specialties.map((specialty) => (
                      <li key={specialty} className="rounded-full border border-white/15 px-3 py-1.5 text-sm text-paper/75">
                        {specialty}
                      </li>
                    ))}
                  </ul>

                  <Link
                    href={`/join?plan=coaching&coach=${coach.name.toLowerCase()}`}
                    className="btn-gold mt-7"
                  >
                    Train with {coach.name}
                    <Icon name="arrow" className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section data-hide-messenger className="bg-gold py-14 text-ink sm:py-16">
        <div className="site-container flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="max-w-3xl font-display text-4xl uppercase leading-[0.95] sm:text-6xl">
              Let&apos;s build your game plan.
            </h2>
            <p className="mt-4 max-w-xl text-[17px] leading-8 text-ink/70">
              Send an inquiry and our team will help you choose the right way to start at {gym.location}.
            </p>
          </div>
          <Link href="/join" className="btn-dark shrink-0 px-7! py-4!">
            Start training
            <Icon name="arrow" className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
