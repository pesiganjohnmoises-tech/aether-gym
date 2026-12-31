import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Icon from "@/components/Icon";
import FloorShowcase, { type FloorZone } from "@/components/v2/FloorShowcase";
import HomeMotion from "@/components/v2/HomeMotion";
import WeekRail from "@/components/v2/WeekRail";
import {
  COACHES,
  COACHING_PACKAGES,
  COACHING_SESSIONS,
  DEFAULT_CONTENT,
  GYM,
  RATES,
  SHAKES,
  TESTIMONIALS,
  hoursFor,
  joinNames,
} from "@/lib/content";
import { mapSearchLink } from "@/lib/links";
import { buildGymJsonLd } from "@/lib/structured-data";
import { weekDays } from "@/lib/v2-home";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://aethergym-tagudin.vercel.app";

const styleVars = (vars: Record<string, string>) => vars as CSSProperties;

export default function Home() {
  const walkIn = RATES.find((rate) => rate.value === "walkin") ?? RATES[0];
  const student = RATES.find((rate) => rate.value === "student") ?? RATES[1] ?? walkIn;
  const regular = RATES.find((rate) => rate.value === "regular") ?? RATES[2] ?? walkIn;
  const homeRates = [walkIn, student, regular];

  const firstSession = COACHING_SESSIONS[0];
  const duoSession = COACHING_SESSIONS[1] ?? firstSession;
  const coachingFrom = firstSession?.price ?? "";
  const coachingUnit = firstSession?.unit ?? "per session";
  const packageList = COACHING_PACKAGES.map((item) => item.sessions).join(", ");
  const packageSavings = Math.max(
    0,
    ...COACHING_PACKAGES.map((item) => Number(item.savings.replace(/[^\d.]/g, "")) || 0),
  );

  const trainingHours = hoursFor(GYM.schedule);
  const hoursSummary = trainingHours.map((row) => `${row.days}: ${row.time}`).join(" · ");
  const mapLink = mapSearchLink(GYM.address);

  const featuredTestimonial = TESTIMONIALS[2] ?? TESTIMONIALS[0];
  const otherTestimonials = TESTIMONIALS.filter((testimonial) => testimonial !== featuredTestimonial).slice(0, 2);

  const jsonLd = buildGymJsonLd(DEFAULT_CONTENT, siteUrl);

  const floorZones: FloorZone[] = [
    {
      title: "Free weights",
      detail:
        "Dumbbells, barbells, plates, and benches for progressive overload — from your first rep to your next PR.",
      image: "/images/dumbbell-rack.webp",
      alt: "Dumbbell rack in the gym",
    },
    {
      title: "Plates & barbells",
      detail: "Loaded bars and racks for squats, presses, deadlifts, and the lifts that build real strength.",
      image: "/images/plates-bw.webp",
      alt: "Weight plates stacked on a rack",
    },
    {
      title: "Room to train",
      detail:
        "Machines, cables, cardio, and open floor — everything you need for a focused session at your own pace.",
      image: "/images/hero-athlete.webp",
      alt: "Lifter setting up under a barbell in a dark gym",
    },
  ];

  const faqs = [
    {
      question: "How much does it cost to join Aether Gym?",
      answer: `${walkIn.name} is ${walkIn.price} ${walkIn.unit}. ${student.name} is ${student.price} ${student.unit} with a valid school ID, and ${regular.name} is ${regular.price} ${regular.unit}. Personal coaching starts at ${coachingFrom} ${coachingUnit}. No hidden fees or sign-up charges.`,
    },
    {
      question: "Where is the gym and when is it open?",
      answer: `${GYM.address}. Training hours — ${hoursSummary}.`,
    },
    {
      question: "Do I need a membership to work out?",
      answer: `No. Walk-ins are welcome during open hours for ${walkIn.price} ${walkIn.unit}, and monthly memberships give you full gym access every open hour. Pay at the front desk — no sign-up fees.`,
    },
    {
      question: "What if I'm a complete beginner?",
      answer: `You'll fit right in. The floor is built for every level, and our coaches can set you up with a plan. One-on-one coaching starts at ${coachingFrom} ${coachingUnit}${duoSession ? `, and duo sessions are ${duoSession.price}.` : "."}`,
    },
    {
      question: "How do I ask a question or sign up?",
      answer: `Send us a message on Messenger, email ${GYM.email}, or drop by during open hours at ${GYM.address}. We usually reply within the day.`,
    },
  ];

  return (
    <>
      <div className="v2-home">
        <HomeMotion />

        {/* Hero */}
        <section id="top" className="v2-hero" aria-labelledby="v2-hero-title">
          <div className="v2-wrap v2-hero__grid">
            <div className="v2-hero__copy">
              <p className="v2-kicker v2-hero__kicker">
                Aether Gym <span aria-hidden="true">·</span> Tagudin, Ilocos Sur
              </p>
              <h1 id="v2-hero-title" className="v2-hero__title">
                <span className="v2-line">
                  <span style={styleVars({ "--line-delay": "80ms" })}>Forge your</span>
                </span>
                <span className="v2-line">
                  <span className="v2-hero__accent" style={styleVars({ "--line-delay": "220ms" })}>
                    strength.
                  </span>
                </span>
              </h1>
              <p className="v2-hero__lede">
                Strength training for every level in Tagudin. Walk in, train monthly, or work with a coach. No hidden
                fees, no sign-up charges.
              </p>
              <div className="v2-hero__actions">
                <a href="#visit" className="v2-btn v2-btn--gold">
                  Start training
                  <Icon name="arrow" className="v2-btn__icon" />
                </a>
                <a href="#rates" className="v2-btn v2-btn--ghost">
                  See rates
                </a>
              </div>
            </div>

            <figure className="v2-hero__media">
              <div className="v2-hero__frame">
                <div className="v2-hero__parallax">
                  <Image
                    src="/images/hero-athlete.webp"
                    alt="Lifter setting up under a barbell on the Aether Gym floor"
                    fill
                    sizes="(max-width: 1023px) 92vw, 42vw"
                    className="v2-hero__img"
                    preload
                  />
                </div>
              </div>
              <figcaption className="v2-hero__caption">
                <span>Strength for every level</span>
                <span className="v2-mono">Tagudin · Ilocos Sur</span>
              </figcaption>
            </figure>
          </div>

          <div className="v2-wrap">
            <dl className="v2-hero__meta">
              {[
                { label: "Walk-in", price: walkIn.price, unit: walkIn.unit },
                { label: "Student monthly", price: student.price, unit: student.unit },
                { label: "Regular monthly", price: regular.price, unit: regular.unit },
              ].map((item) => (
                <div key={item.label} className="v2-hero__metaItem">
                  <dt>{item.label}</dt>
                  <dd className="v2-hero__price">{item.price}</dd>
                  <dd className="v2-hero__unit">{item.unit}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Motto ticker */}
        <div className="v2-ticker" aria-hidden="true">
          <div className="v2-ticker__track">
            {[0, 1].map((group) => (
              <span key={group} className="v2-ticker__group">
                Train hard <i>✦</i> Stay focused <i>✦</i> Be unstoppable <i>✦</i> Forge your strength <i>✦</i>
              </span>
            ))}
          </div>
        </div>

        {/* Manifesto */}
        <section id="manifesto" className="v2-section v2-manifesto" aria-labelledby="v2-manifesto-title">
          <div className="v2-wrap">
            <div className="v2-manifesto__grid">
              <p className="v2-kicker" data-reveal>
                The Aether standard
              </p>
              <div>
                <h2 id="v2-manifesto-title" className="v2-manifesto__statement" data-reveal>
                  No egos.
                  <br />
                  <span className="v2-gold">No shortcuts.</span>
                  <br />
                  Just the work.
                </h2>
                <div className="v2-manifesto__body">
                  <p data-reveal style={styleVars({ "--reveal-delay": "80ms" })}>
                    Aether is Tagudin&apos;s strength training community — a place to show up, put in the work, and
                    become stronger than yesterday.
                  </p>
                  <p data-reveal style={styleVars({ "--reveal-delay": "160ms" })}>
                    Whether you&apos;re chasing a first pull-up, a personal best, or simply a healthier routine,
                    you&apos;ll find the equipment, coaching, and people to keep you moving forward.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Three steps */}
        <section id="path" className="v2-section v2-section--soft" aria-labelledby="v2-steps-title">
          <div className="v2-wrap">
            <header className="v2-sechead" data-reveal>
              <div>
                <p className="v2-kicker">Three ways in</p>
                <h2 id="v2-steps-title" className="v2-sechead__title">
                  Pick your pace.
                  <br />
                  <span className="v2-gold">Start there.</span>
                </h2>
              </div>
              <p className="v2-sechead__copy">
                Try the gym for a day, train all month, or get a plan built around you. No sign-up fees, no long
                contracts.
              </p>
            </header>

            <ol className="v2-steps">
              <li className="v2-step" data-reveal>
                <span className="v2-step__num" aria-hidden="true">
                  01
                </span>
                <h3>Walk in</h3>
                <p>Try the floor for a day. No commitment, no monthly contract — just a full session on your schedule.</p>
                <p className="v2-step__price">
                  <strong>{walkIn.price}</strong>
                  <span>{walkIn.unit}</span>
                </p>
              </li>
              <li className="v2-step" data-reveal style={styleVars({ "--reveal-delay": "100ms" })}>
                <span className="v2-step__num" aria-hidden="true">
                  02
                </span>
                <h3>Train monthly</h3>
                <p>
                  Build a routine with full access all month. Student rate with a valid school ID; one simple regular
                  rate for everyone else.
                </p>
                <p className="v2-step__price">
                  <strong>{student.price}</strong>
                  <span>
                    student {student.unit} · {regular.price} regular
                  </span>
                </p>
              </li>
              <li className="v2-step" data-reveal style={styleVars({ "--reveal-delay": "200ms" })}>
                <span className="v2-step__num" aria-hidden="true">
                  03
                </span>
                <h3>Work with a coach</h3>
                <p>
                  One-on-one guidance built around your goals and current level — or train with a partner and split the
                  session.
                </p>
                <p className="v2-step__price">
                  <strong>{firstSession?.price}</strong>
                  <span>
                    {firstSession?.unit} · duo {duoSession?.price}
                  </span>
                </p>
              </li>
            </ol>
          </div>
        </section>

        {/* The floor */}
        <section id="floor" className="v2-section v2-section--chalk" aria-labelledby="v2-floor-title">
          <div className="v2-wrap">
            <header className="v2-sechead" data-reveal>
              <div>
                <p className="v2-kicker">The floor</p>
                <h2 id="v2-floor-title" className="v2-sechead__title">
                  Built for
                  <br />
                  the work.
                </h2>
              </div>
              <p className="v2-sechead__copy">
                Everything you need to start strong, from a first session to a personal best — weights, machines,
                cardio, and room to train at your own pace.
              </p>
            </header>
            <FloorShowcase zones={floorZones} />
          </div>
        </section>

        {/* Coaches */}
        <section id="coaches" className="v2-section" aria-labelledby="v2-coaches-title">
          <div className="v2-wrap">
            <header className="v2-sechead" data-reveal>
              <div>
                <p className="v2-kicker">The coaches</p>
                <h2 id="v2-coaches-title" className="v2-sechead__title">
                  Train with people
                  <br />
                  <span className="v2-gold">who care.</span>
                </h2>
              </div>
              <p className="v2-sechead__copy">
                {joinNames(COACHES.map((coach) => coach.name))} bring practical experience and a supportive approach to
                every session.
              </p>
            </header>

            <div className="v2-coaches__rail">
              {COACHES.map((coach, index) => (
                <article
                  key={coach.name}
                  className="v2-coach"
                  data-reveal
                  style={styleVars({ "--reveal-delay": `${index * 90}ms` })}
                >
                  <div className="v2-coach__photo">
                    <Image
                      src={coach.image}
                      alt={`${coach.name}, coach at Aether Gym Tagudin`}
                      fill
                      sizes="(max-width: 767px) 78vw, 30vw"
                      className="v2-coach__img"
                    />
                    <span className="v2-coach__num v2-mono" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="v2-coach__name">{coach.name}</h3>
                  <p className="v2-coach__specialties">{coach.specialties.join(" · ")}</p>
                  <p className="v2-coach__intro">{coach.intro}</p>
                  <p className="v2-coach__stats">
                    {coach.gymYears} years in the gym <span aria-hidden="true">·</span> {coach.coachingYears} years
                    coaching
                  </p>
                </article>
              ))}
            </div>

            <p className="v2-inline-row" data-reveal>
              <span>
                Personal coaching starts at {coachingFrom} {coachingUnit}.
              </span>
              <a href="#visit" className="v2-inline-link">
                Work with a coach
                <Icon name="arrow" className="v2-btn__icon" />
              </a>
            </p>
          </div>
        </section>

        {/* A week at Aether */}
        <section id="week" className="v2-section v2-section--chalk v2-weeksec" aria-labelledby="v2-week-title">
          <div className="v2-wrap">
            <header className="v2-sechead" data-reveal>
              <div>
                <p className="v2-kicker">A week at Aether</p>
                <h2 id="v2-week-title" className="v2-sechead__title">
                  Open six days.
                  <br />
                  <span className="v2-gold-deep">Ready when you are.</span>
                </h2>
              </div>
              <p className="v2-sechead__copy">
                Walk in during open hours. No booking, no class schedule — just the floor, set up for your session.
              </p>
            </header>
          </div>
          <WeekRail days={weekDays(GYM.schedule)} />
        </section>

        {/* Rates */}
        <section id="rates" className="v2-section v2-section--soft" aria-labelledby="v2-rates-title">
          <div className="v2-wrap">
            <header className="v2-sechead" data-reveal>
              <div>
                <p className="v2-kicker">Simple rates</p>
                <h2 id="v2-rates-title" className="v2-sechead__title">
                  Simple rates.
                  <br />
                  <span className="v2-gold">No surprises.</span>
                </h2>
              </div>
              <p className="v2-sechead__copy">
                Straightforward pricing with no hidden fees or sign-up charges. Pick the way you want to train.
              </p>
            </header>

            <div className="v2-rates">
              {homeRates.map((rate, index) => (
                <article
                  key={rate.value}
                  className={`v2-rate${rate.featured ? " is-featured" : ""}`}
                  data-reveal
                  style={styleVars({ "--reveal-delay": `${index * 90}ms` })}
                >
                  <div className="v2-rate__head">
                    <span className="v2-mono" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h3>{rate.name}</h3>
                  </div>
                  <p className="v2-rate__price">
                    {rate.price}
                    <small>{rate.unit}</small>
                  </p>
                  <p className="v2-rate__note">{rate.note}</p>
                  <ul className="v2-rate__features">
                    {rate.features.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>

            {firstSession && (
              <div className="v2-coaching" data-reveal>
                <div>
                  <p className="v2-kicker">Personal coaching</p>
                  <h3 className="v2-coaching__title">
                    From {firstSession.price} <span>{firstSession.unit}</span>
                  </h3>
                  <p className="v2-coaching__copy">
                    {duoSession ? `Duo sessions ${duoSession.price} · ${duoSession.unit}. ` : ""}
                    {packageList
                      ? `${packageList}-session packages are available`
                      : "Coaching packages are available"}
                    {packageSavings > 0 ? ` — save up to ₱${packageSavings.toLocaleString("en-US")}.` : "."}
                  </p>
                </div>
                <a href="#visit" className="v2-btn v2-btn--gold">
                  Ask about coaching
                  <Icon name="arrow" className="v2-btn__icon" />
                </a>
              </div>
            )}

            <p className="v2-fineprint" data-reveal>
              Walk-ins are welcome during open hours. Student rate requires a valid school ID. Monthly memberships start
              on your first day.
            </p>
          </div>
        </section>

        {/* Fuel bar */}
        <section id="shakes" className="v2-section v2-section--chalk-soft" aria-labelledby="v2-shakes-title">
          <div className="v2-wrap">
            <header className="v2-sechead" data-reveal>
              <div>
                <p className="v2-kicker">Fuel bar</p>
                <h2 id="v2-shakes-title" className="v2-sechead__title">
                  Fuel after
                  <br />
                  the work.
                </h2>
              </div>
              <p className="v2-sechead__copy">
                Five cold shakes blended at the gym. Prices and macros from the Aether shake menu.
              </p>
            </header>

            <div className="v2-shakes">
              {SHAKES.map((shake, index) => (
                <article
                  key={shake.name}
                  className="v2-shake"
                  data-reveal
                  style={styleVars({ "--reveal-delay": `${index * 70}ms` })}
                >
                  <div className="v2-shake__frame">
                    <Image
                      src={shake.image}
                      alt={`${shake.name} shake`}
                      fill
                      sizes="(max-width: 639px) 46vw, (max-width: 1023px) 30vw, 18vw"
                      className="v2-shake__img"
                    />
                  </div>
                  <div className="v2-shake__row">
                    <h3>{shake.name}</h3>
                    <span>{shake.price}</span>
                  </div>
                  <p className="v2-shake__macros">
                    {shake.protein} protein
                    <br />
                    {shake.calories}
                  </p>
                </article>
              ))}
            </div>

            <p className="v2-fineprint" data-reveal>
              Ask at the front desk for today&apos;s flavors. Macros and prices from the Aether shake menu.
            </p>
          </div>
        </section>

        {/* Community */}
        {featuredTestimonial && (
          <section id="community" className="v2-section" aria-labelledby="v2-community-title">
            <div className="v2-wrap">
              <header className="v2-sechead" data-reveal>
                <div>
                  <p className="v2-kicker">The community</p>
                  <h2 id="v2-community-title" className="v2-sechead__title">
                    Good energy.
                    <br />
                    <span className="v2-gold">Great company.</span>
                  </h2>
                </div>
                <p className="v2-sechead__copy">
                  The best gym in town is the one that keeps you coming back. Here&apos;s what members say.
                </p>
              </header>

              <div className="v2-quotes">
                <figure className="v2-quote v2-quote--feature" data-reveal>
                  <span className="v2-quote__mark" aria-hidden="true">
                    &ldquo;
                  </span>
                  <blockquote>&ldquo;{featuredTestimonial.quote}&rdquo;</blockquote>
                  <figcaption>{featuredTestimonial.name}</figcaption>
                </figure>

                {otherTestimonials.length > 0 && (
                  <div className="v2-quote__side">
                    {otherTestimonials.map((testimonial, index) => (
                      <figure
                        key={`${testimonial.name}-${testimonial.quote}`}
                        className="v2-quote"
                        data-reveal
                        style={styleVars({ "--reveal-delay": `${(index + 1) * 90}ms` })}
                      >
                        <blockquote>&ldquo;{testimonial.quote}&rdquo;</blockquote>
                        <figcaption>{testimonial.name}</figcaption>
                      </figure>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Visit + FAQ */}
        <section id="visit" className="v2-section v2-section--soft" aria-labelledby="v2-visit-title">
          <div className="v2-wrap">
            <header className="v2-sechead" data-reveal>
              <div>
                <p className="v2-kicker">Visit Aether</p>
                <h2 id="v2-visit-title" className="v2-sechead__title">
                  Come find
                  <br />
                  <span className="v2-gold">your strength.</span>
                </h2>
              </div>
              <p className="v2-sechead__copy">
                Walk in during open hours, or message us and we&apos;ll help you pick the right plan.
              </p>
            </header>

            <div className="v2-visit__grid">
              <div className="v2-visit__left" data-reveal>
                <div className="v2-visit__panel">
                  <p className="v2-kicker">Start training</p>
                  <h3 className="v2-visit__subtitle">Walk in during open hours.</h3>
                  <p className="v2-visit__copy">
                    No sign-up fee, no booking needed. Pay at the front desk — walk-in, monthly, or ask about coaching.
                  </p>
                  <div className="v2-visit__actions">
                    <a href={GYM.messenger} target="_blank" rel="noreferrer" className="v2-btn v2-btn--gold">
                      <Icon name="messenger" className="v2-btn__icon" />
                      Message us on Messenger
                    </a>
                    <a href={mapLink} target="_blank" rel="noreferrer" className="v2-btn v2-btn--ghost">
                      Get directions
                      <Icon name="external" className="v2-btn__icon" />
                    </a>
                  </div>
                </div>

                <dl className="v2-facts">
                  <div>
                    <dt className="v2-mono">Address</dt>
                    <dd>
                      <a href={mapLink} target="_blank" rel="noreferrer">
                        {GYM.address}
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt className="v2-mono">Email</dt>
                    <dd>
                      <a href={`mailto:${GYM.email}`}>{GYM.email}</a>
                    </dd>
                  </div>
                  <div>
                    <dt className="v2-mono">Hours</dt>
                    <dd>
                      <ul className="v2-facts__hours">
                        {trainingHours.map((row) => (
                          <li key={row.days}>
                            <span>{row.days}</span>
                            <span>{row.time}</span>
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                </dl>
              </div>

              <div id="faq" className="v2-visit__faq" data-reveal>
                <p className="v2-kicker">Questions? Answered.</p>
                <h3 className="v2-visit__subtitle">Straight answers before you step on the floor.</h3>
                <div className="v2-faqs">
                  {faqs.map((faq, index) => (
                    <details key={faq.question} className="v2-faq" open={index === 0}>
                      <summary>
                        <span>{faq.question}</span>
                        <span className="v2-faq__plus" aria-hidden="true">
                          +
                        </span>
                      </summary>
                      <p className="v2-faq__answer">{faq.answer}</p>
                    </details>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
