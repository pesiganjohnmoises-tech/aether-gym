import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/Icon";
import Reveal from "@/components/Reveal";
import { GYM, RATES, AMENITIES, TESTIMONIALS, COACHES, SHAKES } from "@/lib/content";

export default function Home() {
  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-white/8">
        <div className="hero-grid pointer-events-none absolute inset-0 -z-10" />
        <div className="pointer-events-none absolute -left-20 top-10 -z-10 font-display text-[24rem] leading-none text-white/[0.018] select-none">A</div>
        <div className="site-container grid min-h-[calc(100svh-76px)] items-center gap-8 py-16 lg:grid-cols-[1.02fr_0.98fr] lg:py-10">
          <div className="relative z-10 max-w-2xl">
            <p className="kicker hero-enter">Tagudin&apos;s strength training community</p>
            <h1 className="hero-enter hero-enter-delay-1 mt-6 font-display text-[clamp(4.3rem,9.2vw,8.4rem)] uppercase leading-[0.84] tracking-[0.005em]">
              Forge<br /><span className="block">your</span><span className="block text-gold">strength.</span>
            </h1>
            <p className="hero-enter hero-enter-delay-2 mt-7 max-w-lg text-lg leading-8 text-paper/60">
              No egos. No shortcuts. Just the equipment, coaching, and community you need to become stronger than yesterday.
            </p>
            <div className="hero-enter hero-enter-delay-2 mt-9 flex flex-wrap gap-3">
              <Link href="/join" className="btn-gold px-7! py-4!">
                Start training <Icon name="arrow" className="h-4 w-4" />
              </Link>
              <Link href="/rates" className="btn-ghost px-7! py-4!">Explore rates</Link>
            </div>
            <dl className="hero-enter hero-enter-delay-3 mt-12 grid max-w-xl grid-cols-3 border-y border-white/10 py-5">
              <div className="border-r border-white/10 pr-3">
                <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-paper/40">Walk-in</dt>
                <dd className="mt-1 font-display text-2xl text-paper sm:text-3xl">₱70</dd>
              </div>
              <div className="border-r border-white/10 px-3 sm:px-6">
                <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-paper/40">Student / mo</dt>
                <dd className="mt-1 font-display text-2xl text-paper sm:text-3xl">₱800</dd>
              </div>
              <div className="pl-3 sm:pl-6">
                <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-paper/40">Monthly</dt>
                <dd className="mt-1 font-display text-2xl text-gold sm:text-3xl">₱850</dd>
              </div>
            </dl>
          </div>

          <div className="hero-enter hero-enter-delay-2 relative mx-auto h-[520px] w-full max-w-[620px] sm:h-[640px] lg:h-[min(720px,82vh)]">
            <div className="absolute inset-x-8 top-8 bottom-0 border border-gold/20" />
            <div className="absolute -right-10 top-16 h-52 w-52 rounded-full bg-gold/15 blur-[90px]" />
            <Image src="/images/aether-logo.webp" alt="" width={500} height={500} sizes="280px" className="absolute -left-2 top-0 z-10 h-32 w-32 opacity-70 sm:h-40 sm:w-40" />
            <div className="hero-image-mask absolute inset-0 overflow-hidden">
              {/* Stock photo: Pexels #1552249 (Pexels License) */}
              <Image
                src="/images/hero-athlete.webp"
                alt="Athlete performing a barbell back squat in a dark gym"
                fill
                sizes="(max-width: 1024px) 100vw, 48vw"
                className="object-cover object-top"
                preload
              />
            </div>
            <div className="absolute right-0 bottom-8 z-10 max-w-[240px] border-l-2 border-gold bg-ink-soft/90 p-5 shadow-2xl backdrop-blur-md sm:right-4">
              <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-gold">
                <Icon name="bolt" className="h-4 w-4" /> Personal coaching
              </div>
              <p className="mt-2 font-heading text-xl font-semibold uppercase leading-tight">Your goals.<br />Your game plan.</p>
              <Link href="/about#coaches" className="mt-3 inline-flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-paper/60 transition-colors hover:text-gold">
                Meet your coaches <Icon name="arrow" className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="overflow-hidden border-b border-gold/20 bg-gold py-3 text-ink" aria-label={GYM.motto}>
        <div className="marquee-track">
          {[0, 1].map((group) => (
            <div key={group} className="flex shrink-0 items-center" aria-hidden={group === 1}>
              {["Train hard", "Stay focused", "Be unstoppable", "Forge your strength"].map((item) => (
                <span key={item} className="flex items-center font-display text-xl uppercase tracking-[0.08em] sm:text-2xl">
                  <span className="px-7">{item}</span><span className="text-2xl">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section className="section-pad relative overflow-hidden">
        <div className="site-container">
          <Reveal>
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="kicker">Everything you need to progress</p>
                <h2 className="section-title">Built for <span className="text-gold">every lifter.</span></h2>
              </div>
              <p className="max-w-sm text-base leading-7 text-paper/50 md:pb-2">From your very first session to your next personal record, there&apos;s a place for you on our training floor.</p>
            </div>
          </Reveal>
          <div className="mt-12 grid gap-px overflow-hidden border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {AMENITIES.map((amenity, index) => (
              <Reveal key={amenity.title} delay={(index % 3) * 90} className="h-full">
                <article className="group relative h-full min-h-56 overflow-hidden bg-ink-soft p-7 transition-colors duration-300 hover:bg-ink-raised sm:p-8">
                  <span className="absolute right-5 top-3 font-display text-6xl text-white/[0.025] transition-colors group-hover:text-gold/[0.06]">0{index + 1}</span>
                  <div className="flex h-11 w-11 items-center justify-center border border-gold/30 bg-gold/5 text-gold transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-110">
                    <Icon name={amenity.icon} className="h-5 w-5" />
                  </div>
                  <h3 className="mt-7 font-heading text-xl font-semibold uppercase tracking-[0.06em]">{amenity.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-paper/50">{amenity.desc}</p>
                  <div className="absolute bottom-0 left-0 h-0.5 w-0 bg-gold transition-all duration-500 group-hover:w-full" />
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="coaches" className="section-pad scroll-mt-20 border-y border-white/8 bg-ink-soft/60">
        <div className="site-container">
          <Reveal>
            <p className="kicker">Guidance that meets you where you are</p>
            <h2 className="section-title">Stronger together.<br /><span className="text-gold">Coached with purpose.</span></h2>
          </Reveal>
          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            {COACHES.map((coach, index) => (
              <Reveal key={coach.name} delay={index * 120}>
                <article className="group grid overflow-hidden border border-white/10 bg-ink sm:grid-cols-[0.9fr_1.1fr]">
                  <div className="relative min-h-[390px] overflow-hidden bg-black sm:min-h-[470px]">
                    <Image src={coach.image} alt={`${coach.name}, Aether Gym personal trainer`} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 45vw, 25vw" className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.035]" />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:to-ink/25" />
                    <span className="absolute left-5 top-5 border border-gold/40 bg-ink/75 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.18em] text-gold backdrop-blur">Personal trainer</span>
                  </div>
                  <div className="flex flex-col p-7 sm:p-8">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">Coach 0{index + 1}</p>
                    <h3 className="mt-2 font-display text-5xl uppercase">{coach.name}</h3>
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
                    <ul className="mt-6 flex flex-wrap gap-2">
                      {coach.specialties.map((specialty) => <li key={specialty} className="border border-white/10 px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-paper/60">{specialty}</li>)}
                    </ul>
                    <Link href={`/join?plan=coaching&coach=${coach.name.toLowerCase()}`} className="mt-auto inline-flex items-center gap-2 pt-7 text-xs font-semibold uppercase tracking-[0.15em] text-gold">
                      Train with {coach.name} <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section-pad relative overflow-hidden">
        <div className="pointer-events-none absolute right-0 top-0 font-display text-[15rem] leading-none text-white/[0.018]">₱</div>
        <div className="site-container relative">
          <Reveal>
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="kicker">Simple rates. Serious results.</p>
                <h2 className="section-title">Pick your plan.<br /><span className="text-gold">Put in the work.</span></h2>
              </div>
              <Link href="/rates" className="btn-ghost self-start md:self-auto">View all coaching rates <Icon name="arrow" className="h-4 w-4" /></Link>
            </div>
          </Reveal>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {RATES.map((rate, index) => (
              <Reveal key={rate.name} delay={index * 100} className="h-full">
                <article className={`interactive-card card flex h-full flex-col p-7 ${rate.featured ? "border-gold/50 bg-gold/[0.035]" : ""}`}>
                  {rate.featured && <span className="absolute right-0 top-0 bg-gold px-3 py-1.5 font-mono text-[8px] uppercase tracking-[0.15em] text-ink">Most consistent</span>}
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-paper/50">{rate.name}</p>
                  <div className="mt-5 flex items-end gap-3">
                    <span className="font-display text-6xl leading-none text-gold">{rate.price}</span>
                    <span className="pb-1 text-xs text-paper/40">{rate.unit}</span>
                  </div>
                  <p className="mt-5 text-sm leading-6 text-paper/50">{rate.note}</p>
                  <ul className="mt-6 mb-8 space-y-3">
                    {rate.features.map((feature) => <li key={feature} className="flex items-center gap-3 text-sm text-paper/70"><Icon name="check" className="h-4 w-4 text-gold" />{feature}</li>)}
                  </ul>
                  <Link href={`/join?plan=${rate.value}`} className={rate.featured ? "btn-gold mt-auto" : "btn-ghost mt-auto"}>Choose {rate.name}</Link>
                </article>
              </Reveal>
            ))}
          </div>
          <Reveal delay={160}>
            <Link href="/rates#coaching-rates" className="group mt-6 flex flex-col gap-5 border border-gold/30 bg-gradient-to-r from-gold/10 to-transparent p-6 transition-colors hover:bg-gold/[0.14] sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div className="flex items-center gap-5">
                <div className="hidden h-14 w-14 items-center justify-center border border-gold/35 text-gold sm:flex"><Icon name="coach" className="h-7 w-7" /></div>
                <div><p className="font-mono text-[9px] uppercase tracking-[0.2em] text-gold">Personal coaching packages</p><h3 className="mt-1 font-heading text-2xl font-semibold uppercase">More sessions. More momentum.</h3></div>
              </div>
              <div className="flex items-center gap-5"><span className="text-sm text-paper/60">Up to <strong className="text-gold">₱4,100 savings</strong></span><Icon name="arrow" className="h-5 w-5 text-gold transition-transform group-hover:translate-x-1" /></div>
            </Link>
          </Reveal>
        </div>
      </section>

      <section id="shakes" className="section-pad scroll-mt-20 border-y border-white/8 bg-[#0b0b0e]">
        <div className="site-container">
          <Reveal>
            <div className="grid gap-6 lg:grid-cols-[1fr_0.65fr] lg:items-end">
              <div><p className="kicker">Aether fuel station</p><h2 className="section-title">Fuel your gains.<br /><span className="text-gold">One shake at a time.</span></h2></div>
              <p className="max-w-md text-base leading-7 text-paper/50 lg:justify-self-end">Refuel after the work is done. Five flavors, serious protein, and something for every kind of craving.</p>
            </div>
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {SHAKES.map((shake, index) => (
              <Reveal key={shake.name} delay={(index % 5) * 70} className="h-full">
                <article className="interactive-card group flex h-full flex-col overflow-hidden border border-white/10 bg-ink-soft">
                  <div className="relative h-64 overflow-hidden bg-[#f8f7f3]">
                    <Image src={shake.image} alt={`${shake.name} protein shake`} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 20vw" className="object-contain p-3 transition-transform duration-500 group-hover:scale-105" />
                    <span className="absolute right-3 top-3 bg-ink px-3 py-1.5 font-display text-xl text-gold shadow-lg">{shake.price}</span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="min-h-12 font-heading text-xl font-semibold uppercase leading-tight">{shake.name}</h3>
                    <div className="mt-4 flex items-baseline gap-2 border-y border-gold/20 py-3"><strong className="font-display text-3xl font-normal text-gold">{shake.protein}</strong><span className="font-mono text-[9px] uppercase tracking-wider text-paper/45">Protein</span></div>
                    <dl className="mt-4 grid grid-cols-3 gap-1 font-mono text-[8px] uppercase text-paper/40">
                      <div><dt>Carbs</dt><dd className="mt-1 text-[10px] text-paper/75">{shake.carbs}</dd></div>
                      <div><dt>Fat</dt><dd className="mt-1 text-[10px] text-paper/75">{shake.fat}</dd></div>
                      <div><dt>Energy</dt><dd className="mt-1 text-[10px] text-paper/75">{shake.calories}</dd></div>
                    </dl>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <p className="mt-6 text-center font-mono text-[9px] uppercase tracking-[0.14em] text-paper/35">Available at the gym · Nutritional values from the Aether shake menu</p>
            <details className="poster-details mx-auto mt-6 max-w-3xl border border-white/10 bg-ink-soft">
              <summary className="flex items-center justify-between gap-4 p-5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors hover:text-gold"><span>View the complete protein menu</span><span className="poster-chevron font-display text-2xl font-normal text-gold transition-transform">+</span></summary>
              <div className="border-t border-white/10 bg-white p-3 sm:p-6"><Image src="/images/protein-menu-poster.webp" alt="Complete Aether Gym protein shake menu with ingredients, nutrition, and prices" width={1055} height={1491} sizes="(max-width: 768px) 100vw, 720px" className="mx-auto h-auto w-full max-w-xl" /></div>
            </details>
          </Reveal>
        </div>
      </section>

      <section className="section-pad">
        <div className="site-container">
          <Reveal><p className="kicker">The Aether community</p><h2 className="section-title">Good energy.<br /><span className="text-gold">Great company.</span></h2></Reveal>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {TESTIMONIALS.map((testimonial, index) => (
              <Reveal key={testimonial.name} delay={index * 100} className="h-full">
                <figure className="interactive-card card flex h-full flex-col p-7 sm:p-8">
                  <span className="font-display text-6xl leading-none text-gold/40">“</span>
                  <blockquote className="mt-2 flex-1 text-lg leading-8 text-paper/75">{testimonial.quote}</blockquote>
                  <figcaption className="mt-7 border-t border-white/10 pt-5 font-mono text-[9px] uppercase tracking-[0.18em] text-gold">{testimonial.name}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="scroll-mt-20 border-y border-white/8 bg-ink-soft/70">
        <div className="site-container grid gap-12 py-20 lg:grid-cols-[0.85fr_1.15fr] lg:items-stretch lg:py-24">
          <Reveal>
            <p className="kicker">Your next session starts here</p>
            <h2 className="section-title">Come find<br /><span className="text-gold">your strength.</span></h2>
            <div className="mt-8 space-y-5">
              <a href="https://www.google.com/maps/search/?api=1&query=PB+Building+Lacong+Tagudin+Ilocos+Sur" target="_blank" rel="noreferrer" className="group flex max-w-md gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-gold/25 text-gold"><Icon name="location" /></span>
                <span><span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-paper/40">Visit the gym</span><span className="mt-1 block text-paper/75 transition-colors group-hover:text-gold">{GYM.address}</span></span>
              </a>
              <a href={`mailto:${GYM.email}`} className="group flex max-w-md gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-gold/25 text-gold"><Icon name="mail" /></span>
                <span><span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-paper/40">Email us</span><span className="mt-1 block break-all text-paper/75 transition-colors group-hover:text-gold">{GYM.email}</span></span>
              </a>
            </div>
            <h3 className="mt-10 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.2em] text-gold"><Icon name="clock" className="h-4 w-4" /> Training hours</h3>
            <ul className="mt-4 max-w-md space-y-3 text-sm">
              {GYM.hours.map((hours) => <li key={hours.days} className="flex justify-between gap-5 border-b border-white/8 pb-3 text-paper/50"><span>{hours.days}</span><span className="text-right text-paper/80">{hours.time}</span></li>)}
            </ul>
          </Reveal>
          <Reveal delay={120} className="min-h-[380px]">
            <div className="relative h-full min-h-[380px] overflow-hidden border border-white/10 bg-black p-2">
              <iframe title="Map showing PB Building Lacong, Aether Gym Tagudin" src="https://www.google.com/maps?q=PB+Building+Lacong,Tagudin,Ilocos+Sur,Philippines&output=embed" className="map-frame h-full min-h-[364px] w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
              <a href="https://www.google.com/maps/search/?api=1&query=PB+Building+Lacong+Tagudin+Ilocos+Sur" target="_blank" rel="noreferrer" className="absolute right-5 bottom-5 flex items-center gap-2 bg-gold px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink shadow-xl">Get directions <Icon name="external" className="h-4 w-4" /></a>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="relative overflow-hidden py-24 text-center sm:py-32">
        <Image src="/images/aether-logo.webp" alt="" width={500} height={500} sizes="420px" className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 opacity-[0.035]" />
        <Reveal className="site-container relative">
          <p className="kicker">One decision. A stronger you.</p>
          <h2 className="mx-auto mt-6 max-w-4xl font-display text-[clamp(3.2rem,8vw,7rem)] uppercase leading-[0.92]">Your first rep<br /><span className="text-gold">starts today.</span></h2>
          <p className="mx-auto mt-6 max-w-lg text-lg leading-8 text-paper/55">Tell us your goal. We&apos;ll help you find the right membership or coaching plan.</p>
          <Link href="/join" className="btn-gold mt-9 px-9! py-4!">Join Aether Gym <Icon name="arrow" className="h-4 w-4" /></Link>
        </Reveal>
      </section>
    </>
  );
}
