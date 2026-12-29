import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/Icon";
import RateTable from "@/components/RateTable";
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
      {/* Opening: pricing is visible immediately */}
      <section data-hide-messenger className="border-b border-white/10">
        <div className="site-container py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 gap-8 xl:grid-cols-[1.15fr_0.85fr] xl:items-end xl:gap-14">
            <div>
              <h1 className="font-display text-[clamp(2.1rem,10vw,5rem)] uppercase leading-[0.9] tracking-[0.005em]">
                Simple rates.
                <br />
                <span className="text-gold">Serious training.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-paper/70">
                Start with a single session or build a consistent routine. No hidden fees. No sign-up charges.
              </p>
            </div>

            <dl className="flex flex-wrap gap-x-8 gap-y-5 border-t border-white/10 pt-6 xl:justify-end xl:border-t-0 xl:pt-0">
              {rates.map((rate) => (
                <div key={rate.value}>
                  <dt className="text-sm text-paper/55">{rate.name}</dt>
                  <dd className="mt-1.5 flex flex-wrap items-baseline gap-1.5">
                    <span className="price-hero text-paper">{rate.price}</span>
                    <span className="text-sm text-paper/55">{rate.unit}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Open gym membership */}
      <section className="section-pad border-b border-ink/10 bg-chalk text-ink">
        <div className="site-container">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-16">
            <h2 className="section-title text-ink">
              Open gym
              <br />
              <span className="text-gold-deep">membership.</span>
            </h2>
            <p className="max-w-md text-[17px] leading-8 text-ink/65 lg:text-right">
              Every plan includes full access to the training floor during open hours.
            </p>
          </div>

          <div className="mt-10">
            <RateTable rates={rates} />
          </div>

          <p className="mt-6 text-sm leading-6 text-ink/65">
            Walk-ins are welcome during open hours. Student rate requires a valid school ID. Monthly memberships
            start on your first day.
          </p>
        </div>
      </section>

      {/* Personal coaching */}
      <section id="coaching-rates" className="section-pad scroll-mt-20 border-b border-white/10 bg-ink">
        <div className="site-container">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_0.8fr] lg:items-end lg:gap-16">
            <h2 className="section-title">
              Coaching built
              <br />
              <span className="text-gold">around you.</span>
            </h2>
            <p className="max-w-lg text-[17px] leading-8 text-paper/65 lg:justify-self-end">
              Get a plan, refine your technique, and stay accountable with {joinNames(coaches.map((coach) => coach.name))}.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
            {coachingSessions.map((session) => (
              <article key={session.name} className="flex h-full flex-col justify-between gap-6 border border-white/10 bg-ink-soft p-6 sm:p-8">
                <div>
                  <h3 className="text-lg font-semibold text-paper">{session.name}</h3>
                  <div className="mt-4 flex flex-wrap items-end gap-x-2 gap-y-1">
                    <span className="price-feature text-paper">{session.price}</span>
                    <span className="pb-1 text-sm text-paper/55">{session.unit}</span>
                  </div>
                  <p className="mt-4 max-w-md text-[15px] leading-7 text-paper/65">{session.note}</p>
                </div>
                <Link href={`/join?plan=${session.value}`} className="btn-ghost self-start">
                  Ask about this session
                  <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </article>
            ))}
          </div>

          <div className="mt-14 flex flex-col gap-2 border-b border-white/10 pb-4 sm:flex-row sm:items-end sm:justify-between">
            <h3 className="font-display text-3xl uppercase leading-none sm:text-4xl">
              Coaching <span className="text-gold">packages</span>
            </h3>
            <p className="text-sm text-paper/55">Pay less per session when you commit to a package.</p>
          </div>

          <div className="grid grid-cols-1 border-b border-white/10 lg:grid-cols-3">
            {coachingPackages.map((item) => (
              <article
                key={item.sessions}
                className={`flex flex-col border-b border-white/10 p-6 last:border-b-0 sm:p-8 lg:border-b-0 lg:border-l lg:border-white/10 lg:first:border-l-0 ${
                  item.featured ? "bg-gold/[0.07]" : ""
                }`}
              >
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-2">
                  <span className="price-feature text-gold">{item.sessions}</span>
                  <span className="text-base text-paper/60">sessions</span>
                  {item.featured && (
                    <span className="ml-auto rounded-full bg-gold px-2.5 py-1 text-xs font-semibold text-ink">
                      Best value
                    </span>
                  )}
                </div>
                <div className="price-feature mt-6 text-paper">{item.price}</div>
                <p className="mt-2 text-sm text-paper/55">{item.perSession}</p>
                <p className="mt-4 text-sm font-medium text-gold-light">{item.savings}</p>
                <Link
                  href={`/join?plan=${item.value}`}
                  className={`${item.featured ? "btn-gold" : "btn-ghost"} mt-6 self-start`}
                >
                  Ask about this package
                  <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </article>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <p className="text-[15px] leading-7 text-paper/65">
              <span className="font-semibold text-paper">50% downpayment</span> to start your coaching package.
            </p>
            <p className="text-[15px] leading-7 text-paper/65">
              <span className="font-semibold text-paper">Student &amp; duo discounts</span> apply to eligible
              packages.
            </p>
            <p className="text-[15px] leading-7 text-paper/65">
              <span className="font-semibold text-paper">One-month validity</span> for discounted coaching packages.
            </p>
          </div>
        </div>
      </section>

      {/* Original posters */}
      <section className="section-pad border-b border-white/10 bg-ink-soft">
        <div className="site-container max-w-4xl">
          <h2 className="font-display text-4xl uppercase leading-none sm:text-5xl">
            The original <span className="text-gold">posters</span>
          </h2>
          <p className="mt-4 max-w-xl text-[17px] leading-8 text-paper/65">
            Prefer the printed versions? Open the Aether Gym rate posters for a quick visual reference.
          </p>

          <div className="mt-8 border-t border-white/10">
            <details className="poster-details border-b border-white/10">
              <summary className="flex items-center justify-between gap-4 py-5 text-[17px] font-semibold text-paper transition-colors hover:text-gold-light">
                <span>Membership rate poster</span>
                <span className="poster-chevron shrink-0 font-display text-2xl font-normal leading-none text-gold transition-transform">
                  +
                </span>
              </summary>
              <div className="pb-6">
                <div className="border border-white/10 bg-black p-4 sm:p-6">
                  <Image
                    src="/images/membership-rates-poster.webp"
                    alt="Aether Gym open gym membership rate poster"
                    width={1054}
                    height={1492}
                    sizes="(max-width: 896px) 100vw, 800px"
                    className="mx-auto h-auto w-full max-w-2xl"
                  />
                </div>
              </div>
            </details>
            <details className="poster-details border-b border-white/10">
              <summary className="flex items-center justify-between gap-4 py-5 text-[17px] font-semibold text-paper transition-colors hover:text-gold-light">
                <span>Coaching rate poster</span>
                <span className="poster-chevron shrink-0 font-display text-2xl font-normal leading-none text-gold transition-transform">
                  +
                </span>
              </summary>
              <div className="pb-6">
                <div className="border border-white/10 bg-black p-4 sm:p-6">
                  <Image
                    src="/images/coaching-rates-poster.webp"
                    alt="Aether Gym personal coaching session and package rates"
                    width={1055}
                    height={1491}
                    sizes="(max-width: 896px) 100vw, 800px"
                    className="mx-auto h-auto w-full max-w-2xl"
                  />
                </div>
              </div>
            </details>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section data-hide-messenger className="bg-gold py-14 text-ink sm:py-20">
        <div className="site-container flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="max-w-3xl font-display text-[clamp(1.5rem,7.6vw,3.75rem)] uppercase leading-[0.95] sm:text-6xl">
              Not sure where to start?
              <br />
              We&apos;ll help you choose.
            </h2>
            <p className="mt-4 max-w-xl text-[17px] leading-8 text-ink/70">
              No pressure. Tell us your goal and we&apos;ll point you to the right plan.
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
