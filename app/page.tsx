import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/Icon";
import OpenStatus from "@/components/OpenStatus";
import RateTable from "@/components/RateTable";
import { hoursFor, joinNames } from "@/lib/content";
import { getContent } from "@/lib/content-store";
import { mapEmbedLink, mapSearchLink, telLink } from "@/lib/links";
import { buildGymJsonLd } from "@/lib/structured-data";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://aethergym-tagudin.vercel.app";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function Home() {
  const content = await getContent();
  const { gym, rates, coachingSessions, coachingPackages, coaches, shakes, testimonials } = content;

  // Look plans up by value instead of position so reordering in /admin is safe.
  const walkIn = rates.find((rate) => rate.value === "walkin") ?? rates[0];
  const student = rates.find((rate) => rate.value === "student") ?? rates[1] ?? walkIn;
  const regular = rates.find((rate) => rate.value === "regular") ?? rates[2] ?? walkIn;
  const homeRates = [walkIn, student, regular];
  const firstSession = coachingSessions[0];
  const duoSession = coachingSessions[1] ?? firstSession;
  const coachingFrom = firstSession?.price ?? "";
  const packageSavings = Math.max(
    0,
    ...coachingPackages.map((item) => Number(item.savings.replace(/[^\d.]/g, "")) || 0),
  );
  const packageList = coachingPackages.map((item) => item.sessions).join(", ");
  const trainingHours = hoursFor(gym.schedule);
  const heroCoach = coaches[0];
  const featuredShake = shakes[0];
  const featuredTestimonial = testimonials[2] ?? testimonials[0];
  const otherTestimonials = testimonials.filter((testimonial) => testimonial !== featuredTestimonial).slice(0, 2);
  const mapLink = mapSearchLink(gym.address);
  const mapEmbed = mapEmbedLink(gym.address);
  const phoneHref = gym.phone ? telLink(gym.phone) : "";
  const jsonLd = buildGymJsonLd(content, siteUrl);
  const hoursSummary = trainingHours.map((row) => `${row.days}: ${row.time}`).join(" · ");

  const ways = [
    {
      title: "Try a walk-in",
      note: walkIn.note,
      price: walkIn.price,
      unit: walkIn.unit,
      href: `/join?plan=${walkIn.value}`,
      cta: "Ask about a walk-in",
    },
    {
      title: "Train monthly",
      note: `${student.name} ${student.price} ${student.unit} with a valid school ID.`,
      price: regular.price,
      unit: regular.unit,
      href: `/join?plan=${regular.value}`,
      cta: "Ask about monthly",
    },
    ...(firstSession
      ? [
          {
            title: "Work with a coach",
            note: firstSession.note,
            price: firstSession.price,
            unit: firstSession.unit,
            href: `/join?plan=${firstSession.value}`,
            cta: "Ask about coaching",
          },
        ]
      : []),
  ];

  const floorItems = [
    {
      title: "Free weights",
      detail: "Dumbbells, barbells, plates, and benches for progressive overload — from your first rep to your next PR.",
    },
    {
      title: "Machines & cables",
      detail: "Cable and station equipment for focused, controlled training.",
    },
    {
      title: "Cardio & conditioning",
      detail: "Warm up, build endurance, or finish strong with cardio and functional conditioning stations.",
    },
    {
      title: "Shakes at the gym",
      detail: "Cold protein shakes at the fuel bar when the work is done.",
    },
  ];

  const faqs = [
    {
      question: "How much does it cost to join Aether Gym?",
      answer: `${walkIn.name} is ${walkIn.price} ${walkIn.unit}. ${student.name} is ${student.price} ${student.unit} with a valid school ID, and ${regular.name} is ${regular.price} ${regular.unit}. Personal coaching starts at ${coachingFrom} ${firstSession?.unit ?? "per session"}. No hidden fees or sign-up charges.`,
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
      answer: `You'll fit right in. The floor is built for every level, and our coaches can set you up with a plan. One-on-one coaching starts at ${coachingFrom} ${firstSession?.unit ?? "per session"}${duoSession ? `, and duo sessions are ${duoSession.price}.` : "."}`,
    },
    {
      question: "How do I ask a question or sign up?",
      answer: `Send an inquiry through our Join form, message us on Messenger, or drop by during open hours at ${gym.address}. We usually reply within the day.`,
    },
  ];

  return (
    <>
      {/* 1 · Hero */}
      <section id="home" data-hide-messenger className="relative overflow-hidden border-b border-white/10">
        <div className="site-container grid grid-cols-1 gap-10 pb-14 pt-10 sm:pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14 lg:pb-20 lg:pt-16">
          <div>
            <h1 className="font-display text-[clamp(3.4rem,7.4vw,7.1rem)] uppercase leading-[0.88] tracking-[0.005em]">
              Forge your
              <br />
              <span className="text-gold">strength.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-paper/70">
              Strength training for every level in Tagudin. Walk in, train monthly, or work with a coach. No hidden
              fees, no sign-up charges.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/join" className="btn-gold px-7! py-4!">
                Start training
                <Icon name="arrow" className="h-4 w-4" />
              </Link>
              <Link href="/rates" className="btn-ghost px-7! py-4!">
                See rates
              </Link>
            </div>

            <dl className="mt-9 grid max-w-xl grid-cols-3 border-y border-white/10 py-5">
              <div className="pr-3">
                <dt className="text-sm text-paper/55">Walk-in</dt>
                <dd className="price-hero mt-1 text-paper">{walkIn.price}</dd>
                <dd className="mt-1 text-xs text-paper/50">{walkIn.unit}</dd>
              </div>
              <div className="border-l border-white/10 px-3 sm:px-6">
                <dt className="text-sm text-paper/55">Student monthly</dt>
                <dd className="price-hero mt-1 text-paper">{student.price}</dd>
                <dd className="mt-1 text-xs text-paper/50">{student.unit}</dd>
              </div>
              <div className="border-l border-white/10 pl-3 sm:pl-6">
                <dt className="text-sm text-paper/55">Regular monthly</dt>
                <dd className="price-hero mt-1 text-gold-light">{regular.price}</dd>
                <dd className="mt-1 text-xs text-paper/50">{regular.unit}</dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
              <a
                href={mapLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-start gap-2 text-[15px] leading-6 text-paper/70 transition-colors hover:text-gold-light"
              >
                <Icon name="location" className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>{gym.address}</span>
              </a>
              <OpenStatus schedule={gym.schedule} className="xl:hidden" />
            </div>
          </div>

          {heroCoach && (
            <div className="mx-auto w-full max-w-[520px] lg:max-w-none">
              <div className="relative aspect-[4/5] overflow-hidden bg-ink-soft">
                <Image
                  src={heroCoach.image}
                  alt={`${heroCoach.name}, personal trainer at Aether Gym Tagudin`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 44vw"
                  className="object-cover object-top"
                  preload
                />
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-white/10 pb-4">
                <p className="text-[15px] text-paper/65">
                  <span className="font-semibold text-paper">{heroCoach.name}</span>, Aether coach
                </p>
                <Link
                  href="/about#coaches"
                  className="inline-flex items-center gap-2 text-[15px] font-medium text-gold-light transition-colors hover:text-gold"
                >
                  Meet the coaches
                  <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2 · Ways to train */}
      <section id="ways" className="section-pad scroll-mt-20 border-b border-white/10 bg-ink-soft">
        <div className="site-container">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[0.9fr_1.1fr] lg:items-end lg:gap-16">
            <h2 className="section-title">
              Pick your pace.
              <br />
              <span className="text-gold">Start there.</span>
            </h2>
            <p className="max-w-xl text-[17px] leading-8 text-paper/65 lg:justify-self-end">
              Try the gym for a day, train all month, or get a plan built around you. No sign-up fees, no long
              contracts.
            </p>
          </div>

          <div className="mt-10 border-t border-white/10">
            {ways.map((way) => (
              <Link
                key={way.title}
                href={way.href}
                className="group grid grid-cols-1 gap-3 border-b border-white/10 py-6 transition-colors hover:bg-white/[0.025] sm:grid-cols-[1.3fr_auto_auto] sm:items-center sm:gap-8 sm:px-2"
              >
                <div className="min-w-0">
                  <h3 className="font-display text-3xl uppercase leading-none sm:text-4xl">{way.title}</h3>
                  <p className="mt-2 max-w-lg text-[15px] leading-6 text-paper/60">{way.note}</p>
                </div>
                <div className="flex items-baseline gap-2 sm:block sm:text-right">
                  <span className="font-display text-3xl leading-none text-paper sm:text-4xl">{way.price}</span>
                  <span className="text-sm text-paper/55 sm:mt-1 sm:block">{way.unit}</span>
                </div>
                <span className="inline-flex items-center gap-2 text-[15px] font-semibold text-gold-light transition-colors group-hover:text-gold">
                  {way.cta}
                  <Icon name="arrow" className="h-4 w-4" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3 · The floor */}
      <section id="floor" className="section-pad scroll-mt-20 border-b border-white/10">
        <div className="site-container grid grid-cols-1 gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
          <div>
            <h2 className="section-title">
              Built for
              <br />
              <span className="text-gold">the work.</span>
            </h2>
            <p className="mt-6 max-w-lg text-[17px] leading-8 text-paper/65">
              Everything you need to start strong, from a first session to a personal best — weights, machines,
              cardio, and room to train at your own pace.
            </p>
            <p className="mt-4 max-w-lg text-[17px] leading-8 text-paper/65">
              No egos. No shortcuts. Just the equipment, coaching, and community to become stronger than yesterday.
            </p>
            <Link
              href="/about"
              className="mt-7 inline-flex items-center gap-2 text-[15px] font-semibold text-gold-light transition-colors hover:text-gold"
            >
              More about Aether
              <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>

          <ul className="border-t border-white/10">
            {floorItems.map((item) => (
              <li key={item.title} className="grid grid-cols-1 gap-2 border-b border-white/10 py-6 sm:grid-cols-[11.5rem_1fr] sm:gap-6">
                <h3 className="font-display text-2xl uppercase leading-none sm:text-[1.75rem]">{item.title}</h3>
                <p className="text-[15px] leading-7 text-paper/65">{item.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 4 · Coaches */}
      <section id="coaches" className="section-pad scroll-mt-20 border-b border-white/10 bg-ink-soft">
        <div className="site-container">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_0.8fr] lg:items-end lg:gap-16">
            <h2 className="section-title">
              Train with people
              <br />
              <span className="text-gold">who care.</span>
            </h2>
            <p className="max-w-md text-[17px] leading-8 text-paper/65 lg:justify-self-end">
              {joinNames(coaches.map((coach) => coach.name))} bring practical experience and a supportive approach to
              every session.
            </p>
          </div>

          <div className="coach-rail -mx-5 mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 md:pb-0">
            {coaches.map((coach) => (
              <article key={coach.name} className="flex h-full w-[82vw] max-w-[340px] shrink-0 snap-start flex-col md:w-auto md:max-w-none">
                <div className="relative aspect-[4/5] overflow-hidden bg-black">
                  <Image
                    src={coach.image}
                    alt={`${coach.name}, personal trainer at Aether Gym Tagudin`}
                    fill
                    sizes="(max-width: 767px) 82vw, (max-width: 1024px) 30vw, 30vw"
                    className="object-cover object-top"
                  />
                </div>
                <div className="flex flex-1 flex-col pt-5">
                  <h3 className="font-display text-4xl uppercase leading-none">{coach.name}</h3>
                  <p className="mt-3 text-[15px] leading-7 text-paper/65">{coach.intro}</p>
                  <p className="mt-4 text-sm leading-6 text-paper/55">
                    {coach.gymYears} years in the gym · {coach.coachingYears} years coaching
                  </p>
                  <p className="mt-2 text-sm leading-6 text-gold-light/90">{coach.specialties.join(" · ")}</p>
                  <Link
                    href={`/join?plan=coaching&coach=${coach.name.toLowerCase()}`}
                    className="mt-auto inline-flex items-center gap-2 self-start pt-6 text-[15px] font-semibold text-paper transition-colors hover:text-gold-light"
                  >
                    Train with {coach.name}
                    <Icon name="arrow" className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px]">
            <Link href="/about#coaches" className="font-semibold text-gold-light transition-colors hover:text-gold">
              Meet the coaches in detail
            </Link>
            <Link href="/rates#coaching-rates" className="text-paper/65 transition-colors hover:text-paper">
              See coaching rates
            </Link>
          </div>
        </div>
      </section>

      {/* 5 · Rates (chalk band) */}
      <section id="rates" className="section-pad scroll-mt-20 border-b border-ink/10 bg-chalk text-ink">
        <div className="site-container">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-16">
            <h2 className="section-title text-ink">
              Simple rates.
              <br />
              <span className="text-gold-deep">No surprises.</span>
            </h2>
            <div className="max-w-md lg:text-right">
              <p className="text-[17px] leading-8 text-ink/65">
                Straightforward pricing with no hidden fees or sign-up charges.
              </p>
              <Link
                href="/rates"
                className="mt-3 inline-flex items-center gap-2 text-[15px] font-semibold text-ink underline decoration-gold-deep decoration-2 underline-offset-4 transition-colors hover:text-gold-deep"
              >
                View all rates &amp; coaching
                <Icon name="arrow" className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="mt-10">
            <RateTable rates={homeRates} />
          </div>

          {firstSession && (
            <div className="mt-8 grid grid-cols-1 gap-6 border-t border-ink/15 pt-8 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <p className="text-sm font-semibold text-gold-deep">Personal coaching</p>
                <h3 className="mt-2 font-display text-3xl uppercase leading-[0.95] text-ink sm:text-4xl">
                  From {firstSession.price}{" "}
                  <span className="font-body text-lg font-medium normal-case tracking-normal text-ink/65">
                    {firstSession.unit}
                  </span>
                </h3>
                <p className="mt-3 max-w-2xl text-[15px] leading-7 text-ink/70">
                  {duoSession ? `Duo sessions ${duoSession.price} · ${duoSession.unit}. ` : ""}
                  {packageList ? `${packageList}-session packages are available` : "Coaching packages are available"}
                  {packageSavings > 0 ? ` — save up to ₱${packageSavings.toLocaleString("en-US")}.` : "."}
                </p>
              </div>
              <Link href="/rates#coaching-rates" className="btn-dark shrink-0">
                Explore coaching
                <Icon name="arrow" className="h-4 w-4" />
              </Link>
            </div>
          )}

          <p className="mt-6 text-sm leading-6 text-ink/65">
            Walk-ins are welcome during open hours. Student rate requires a valid school ID. Monthly memberships
            start on your first day.
          </p>
        </div>
      </section>

      {/* 6 · Fuel bar (soft chalk band) */}
      <section id="shakes" className="section-pad scroll-mt-20 border-b border-ink/10 bg-chalk-soft text-ink">
        <div className="site-container">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-16">
            <h2 className="section-title text-ink">
              Fuel after
              <br />
              <span className="text-gold-deep">the work.</span>
            </h2>
            <p className="max-w-md text-[17px] leading-8 text-ink/65 lg:text-right">
              Five cold shakes blended at the gym. Prices and macros from the Aether shake menu.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-start lg:gap-12">
            {featuredShake && (
              <figure className="hidden bg-white p-6 lg:block xl:p-8">
                <div className="relative mx-auto aspect-[4/5] w-full max-w-[280px]">
                  <Image
                    src={featuredShake.image}
                    alt={`${featuredShake.name} protein shake`}
                    fill
                    sizes="(max-width: 1280px) 260px, 300px"
                    className="object-contain"
                  />
                </div>
                <figcaption className="mt-3 flex items-baseline justify-between gap-4 border-t border-ink/10 pt-4">
                  <span className="font-display text-2xl uppercase leading-none text-ink">{featuredShake.name}</span>
                  <span className="font-display text-2xl leading-none text-ink">{featuredShake.price}</span>
                </figcaption>
                <p className="mt-2 text-sm leading-6 text-ink/65">
                  <span className="whitespace-nowrap">{featuredShake.protein}</span> protein · {featuredShake.calories}
                </p>
              </figure>
            )}

            <ul className="border-t border-ink/15">
              {shakes.map((shake) => (
                <li
                  key={shake.name}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-ink/15 py-4 sm:grid sm:grid-cols-[68px_minmax(0,1fr)_auto] sm:gap-5"
                >
                  <div className="relative h-[56px] w-[56px] shrink-0 bg-white sm:h-[68px] sm:w-[68px]">
                    <Image
                      src={shake.image}
                      alt=""
                      fill
                      sizes="68px"
                      className="object-contain p-1"
                    />
                  </div>
                  <div className="min-w-[130px] flex-1 sm:min-w-0">
                    <h3 className="text-[17px] font-semibold leading-tight text-ink">{shake.name}</h3>
                    <p className="mt-1 text-sm leading-6 text-ink/65">
                      <span className="whitespace-nowrap">{shake.protein}</span> protein ·{" "}
                      <span className="whitespace-nowrap">{shake.carbs}</span> carbs ·{" "}
                      <span className="whitespace-nowrap">{shake.fat}</span> fat · {shake.calories}
                    </p>
                  </div>
                  <span className="shrink-0 font-display text-2xl leading-none text-ink">{shake.price}</span>
                </li>
              ))}
            </ul>
          </div>

          <details className="poster-details mt-8 border-t border-ink/15">
            <summary className="flex items-center justify-between gap-4 py-4 text-[15px] font-semibold text-ink transition-colors hover:text-gold-deep">
              <span>View the complete protein menu poster</span>
              <span className="poster-chevron shrink-0 font-display text-2xl font-normal leading-none text-ink transition-transform">
                +
              </span>
            </summary>
            <div className="mt-1 border border-ink/10 bg-white p-3 sm:p-6">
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
      </section>

      {/* 7 · Community */}
      {featuredTestimonial && (
        <section className="section-pad border-b border-white/10">
          <div className="site-container">
            <div className="max-w-3xl">
              <h2 className="section-title">
                Good energy.
                <br />
                <span className="text-gold">Great company.</span>
              </h2>
              <p className="mt-5 max-w-xl text-[17px] leading-8 text-paper/65">
                The best gym in town is the one that keeps you coming back. Here&apos;s what members say.
              </p>
            </div>

            <div
              className={`mt-10 grid grid-cols-1 gap-8 ${
                otherTestimonials.length > 0 ? "lg:grid-cols-[1.15fr_0.85fr] lg:gap-12" : ""
              }`}
            >
              <figure className="border-t-2 border-gold pt-6">
                <blockquote className="text-2xl font-semibold leading-[1.3] tracking-[-0.01em] text-paper sm:text-3xl lg:text-[2.1rem]">
                  &ldquo;{featuredTestimonial.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-6 text-[15px] font-medium text-paper/55">
                  {featuredTestimonial.name}
                </figcaption>
              </figure>

              {otherTestimonials.length > 0 && (
                <div>
                  {otherTestimonials.map((testimonial, index) => (
                    <figure
                      key={`${testimonial.name}-${testimonial.quote}`}
                      className={`border-t border-white/10 py-6 first:pt-0 lg:first:border-t-0 lg:first:pt-0 ${
                        index === 0 ? "lg:border-t-0" : ""
                      }`}
                    >
                      <blockquote className="text-lg leading-8 text-paper/75">
                        &ldquo;{testimonial.quote}&rdquo;
                      </blockquote>
                      <figcaption className="mt-3 text-[15px] text-paper/50">{testimonial.name}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 8 · Visit + FAQ */}
      <section id="contact" data-hide-messenger className="section-pad scroll-mt-20 border-b border-white/10 bg-ink-soft">
        <div className="site-container">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
            <div>
              <h2 className="section-title">
                Come find
                <br />
                <span className="text-gold">your strength.</span>
              </h2>
              <p className="mt-5 max-w-lg text-[17px] leading-8 text-paper/65">
                Walk in during open hours, or send an inquiry and we&apos;ll help you pick the right plan.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/join" className="btn-gold px-7! py-4!">
                  Start training
                  <Icon name="arrow" className="h-4 w-4" />
                </Link>
                <a href={gym.messenger} target="_blank" rel="noreferrer" className="btn-ghost px-6! py-4!">
                  <Icon name="messenger" className="h-4 w-4" />
                  Message us
                </a>
              </div>

              <div className="mt-9 space-y-4 border-t border-white/10 pt-6">
                <a href={mapLink} target="_blank" rel="noreferrer" className="group flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-white/15 text-gold">
                    <Icon name="location" className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-sm text-paper/50">Visit the gym</span>
                    <span className="mt-0.5 block text-[15px] leading-6 text-paper/80 transition-colors group-hover:text-gold-light">
                      {gym.address}
                    </span>
                  </span>
                </a>
                <a href={`mailto:${gym.email}`} className="group flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-white/15 text-gold">
                    <Icon name="mail" className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-sm text-paper/50">Email us</span>
                    <span className="mt-0.5 block break-all text-[15px] leading-6 text-paper/80 transition-colors group-hover:text-gold-light">
                      {gym.email}
                    </span>
                  </span>
                </a>
                {gym.phone && (
                  <a href={phoneHref} className="group flex gap-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-white/15 text-gold">
                      <Icon name="phone" className="h-4 w-4" />
                    </span>
                    <span>
                      <span className="block text-sm text-paper/50">Call or text</span>
                      <span className="mt-0.5 block text-[15px] leading-6 text-paper/80 transition-colors group-hover:text-gold-light">
                        {gym.phone}
                      </span>
                    </span>
                  </a>
                )}
              </div>

              <div className="mt-8 border-t border-white/10 pt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="inline-flex items-center gap-2 text-base font-semibold text-paper">
                    <Icon name="clock" className="h-4 w-4 text-gold" />
                    Training hours
                  </h3>
                  <OpenStatus schedule={gym.schedule} />
                </div>
                <ul className="mt-4 text-[15px]">
                  {trainingHours.map((row) => (
                    <li key={row.days} className="flex justify-between gap-5 border-b border-white/8 py-3 last:border-b-0">
                      <span className="text-paper/65">{row.days}</span>
                      <span className={row.time === "Closed" ? "text-right text-paper/55" : "text-right text-paper/85"}>
                        {row.time}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="min-h-[340px]">
              <div className="relative h-full min-h-[340px] overflow-hidden border border-white/10 bg-black p-2">
                <iframe
                  title="Map showing Aether Gym Tagudin"
                  src={mapEmbed}
                  className="map-frame h-full min-h-[324px] w-full"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <a
                  href={mapLink}
                  target="_blank"
                  rel="noreferrer"
                  className="absolute bottom-5 right-5 inline-flex items-center gap-2 rounded-[0.2rem] bg-gold px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-gold-light"
                >
                  Get directions
                  <Icon name="external" className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>

          <div id="faq" className="mt-16 scroll-mt-28 border-t border-white/10 pt-12">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-14">
              <div>
                <h2 className="section-title">
                  Questions?
                  <br />
                  <span className="text-gold">Answered.</span>
                </h2>
                <p className="mt-5 max-w-sm text-[17px] leading-8 text-paper/65">
                  Straight answers before you step on the floor. Still unsure? Message us — we usually reply within
                  the day.
                </p>
              </div>
              <div className="border-t border-white/10">
                {faqs.map((faq) => (
                  <details key={faq.question} className="poster-details border-b border-white/10">
                    <summary className="flex items-center justify-between gap-5 py-5 text-base font-semibold leading-snug text-paper transition-colors hover:text-gold-light sm:text-[17px]">
                      <span>{faq.question}</span>
                      <span className="poster-chevron shrink-0 font-display text-2xl font-normal leading-none text-gold transition-transform">
                        +
                      </span>
                    </summary>
                    <p className="max-w-2xl pb-5 text-[15px] leading-7 text-paper/70">{faq.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
