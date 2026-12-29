import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
import { submitLead } from "@/lib/actions";
import SubmitButton from "@/components/SubmitButton";
import { getContent } from "@/lib/content-store";
import { interestOptions } from "@/lib/interest-options";
import { telLink } from "@/lib/links";

export const metadata: Metadata = {
  title: "Join Now",
  description: "Start at Aether Gym Tagudin. Inquire about walk-ins, monthly memberships, personal coaching, or discounted coaching packages.",
  alternates: { canonical: "/join" },
};

export const instant = false;

const nextSteps = [
  {
    title: "Tell us what you're after",
    detail: "Share your goal, experience, and whether you prefer open gym, personal coaching, or both.",
  },
  {
    title: "We reply within the day",
    detail: "The Aether team will get back to you and help you choose the plan that fits.",
  },
  {
    title: "Start at your pace",
    detail: "Show up during open hours. Pay at the front desk — no sign-up fees.",
  },
];

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string; error?: string; plan?: string; coach?: string }>;
}) {
  const { submitted, error, plan, coach } = await searchParams;
  const content = await getContent();
  const { gym, coaches } = content;
  const { openGym: openGymInterests, coaching: coachingInterests, all: allInterests } = interestOptions(content);
  const selectedPlan = allInterests.some((item) => item.value === plan) ? plan : "";
  const matchedCoach = coaches.find((item) => item.name.toLowerCase() === coach);
  const initialMessage = matchedCoach ? `Hi! I'm interested in training with Coach ${matchedCoach.name}. ` : "";

  const errorMessages: Record<string, string> = {
    "1": "Please enter your full name.",
    "2": "Please enter a valid contact number.",
    "3": "Please enter a valid email address.",
    "4": "Please choose what you're interested in.",
    "5": `Something went wrong on our end. Please email us at ${gym.email}.`,
  };

  return (
    <section className="py-10 sm:py-14 lg:py-16">
      <div className="site-container">
        <div className="grid grid-cols-1 gap-x-10 gap-y-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-x-14">
          {/* Heading */}
          <div className="lg:col-start-1 lg:row-start-1">
            <h1 className="font-display text-[clamp(3.1rem,7vw,6.4rem)] uppercase leading-[0.9] tracking-[0.005em]">
              Let&apos;s get
              <br />
              <span className="text-gold">to work.</span>
            </h1>
            <p className="mt-5 max-w-md text-lg leading-8 text-paper/70">
              Tell us a little about yourself and what you want to achieve. The Aether team will get back to you
              within the day.
            </p>
          </div>

          {/* Form / success card — first after the heading on mobile */}
          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            {submitted ? (
              <div className="border border-ink/10 bg-chalk p-7 text-ink sm:p-10">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-ink text-gold">
                  <Icon name="check" className="h-6 w-6" />
                </div>
                <p className="mt-6 text-sm font-semibold text-gold-deep">Inquiry received</p>
                <h2 className="mt-2 font-display text-5xl uppercase leading-[0.95] sm:text-6xl">
                  Salamat!
                  <br />
                  We&apos;ll talk soon.
                </h2>
                <p className="mt-5 max-w-md text-[17px] leading-8 text-ink/70">
                  We received your inquiry and will contact you within the day. Until then, get ready to forge your
                  strength.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href="/" className="btn-dark">
                    Back to home
                  </Link>
                  <Link href="/about#coaches" className="btn-outline-dark">
                    Meet the coaches
                  </Link>
                </div>
              </div>
            ) : (
              <form
                action={submitLead}
                className="form-light border border-ink/10 bg-chalk p-6 text-ink shadow-[0_24px_60px_rgba(0,0,0,0.22)] sm:p-8"
              >
                <div aria-hidden="true" className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
                  <label htmlFor="company">Company</label>
                  <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" />
                </div>

                <div className="mb-7 border-b border-ink/15 pb-5">
                  <h2 className="font-display text-3xl uppercase leading-none sm:text-4xl">Start your journey</h2>
                  <p className="mt-2 text-[15px] leading-7 text-ink/65">
                    Fields marked <span className="font-semibold text-red-700">*</span> are required. We&apos;ll only
                    use your details to reply.
                  </p>
                </div>

                {error && (
                  <p role="alert" className="mb-6 border border-red-700/30 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">
                    {errorMessages[error] ?? "Please check your details and try again."}
                  </p>
                )}

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className="mb-2 block text-sm font-semibold text-ink">
                      Full name <span className="text-red-700">*</span>
                    </label>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      maxLength={120}
                      placeholder="Juan Dela Cruz"
                      className="field"
                    />
                  </div>
                  <div>
                    <label htmlFor="phone" className="mb-2 block text-sm font-semibold text-ink">
                      Mobile number <span className="text-red-700">*</span>
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      required
                      maxLength={30}
                      placeholder="09XX XXX XXXX"
                      className="field"
                    />
                  </div>
                </div>

                <div className="mt-5">
                  <label htmlFor="email" className="mb-2 block text-sm font-semibold text-ink">
                    Email <span className="font-normal text-ink/60">(optional)</span>
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={120}
                    placeholder="you@example.com"
                    className="field"
                  />
                </div>

                <div className="mt-5">
                  <label htmlFor="interest" className="mb-2 block text-sm font-semibold text-ink">
                    I&apos;m interested in <span className="text-red-700">*</span>
                  </label>
                  <select id="interest" name="interest" required className="field" defaultValue={selectedPlan}>
                    <option value="" disabled>
                      Choose your way to start…
                    </option>
                    <optgroup label="Open gym">
                      {openGymInterests.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Personal coaching">
                      {coachingInterests.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                <div className="mt-5">
                  <label htmlFor="message" className="mb-2 block text-sm font-semibold text-ink">
                    Your goal or question <span className="font-normal text-ink/60">(optional)</span>
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    rows={5}
                    maxLength={1000}
                    defaultValue={initialMessage}
                    placeholder="Tell us about your goals, experience, preferred coach, or training schedule…"
                    className="field"
                  />
                </div>

                <SubmitButton>Send my inquiry</SubmitButton>
                <p className="mt-4 text-center text-[13px] leading-6 text-ink/65">
                  By submitting, you agree that our team may contact you about your inquiry. Your details stay
                  private.
                </p>
              </form>
            )}
          </div>

          {/* What happens next + direct contact — below the form on mobile */}
          <div className="border-t border-white/10 pt-7 lg:col-start-1 lg:row-start-2">
            <h2 className="font-display text-3xl uppercase leading-none">What happens next</h2>
            <ol className="mt-5">
              {nextSteps.map((step, index) => (
                <li key={step.title} className="grid grid-cols-[1.75rem_1fr] gap-3 border-b border-white/10 pb-4 pt-4 first:pt-0 last:border-b-0 last:pb-0">
                  <span className="font-display text-2xl leading-none text-gold">{index + 1}</span>
                  <div>
                    <h3 className="text-base font-semibold text-paper">{step.title}</h3>
                    <p className="mt-1 text-[15px] leading-7 text-paper/65">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-7 space-y-3 border-t border-white/10 pt-6 text-[15px] leading-6">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-paper/50">Prefer email?</span>
                <a href={`mailto:${gym.email}`} className="inline-flex items-center gap-2 break-all text-paper/85 transition-colors hover:text-gold-light">
                  <Icon name="mail" className="h-4 w-4 shrink-0 text-gold" />
                  {gym.email}
                </a>
              </p>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-paper/50">Prefer to chat?</span>
                <a href={gym.messenger} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-paper/85 transition-colors hover:text-gold-light">
                  <Icon name="messenger" className="h-4 w-4 shrink-0 text-gold" />
                  Message us on Messenger
                </a>
              </p>
              {gym.phone && (
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-paper/50">Prefer to call?</span>
                  <a href={telLink(gym.phone)} className="inline-flex items-center gap-2 text-paper/85 transition-colors hover:text-gold-light">
                    <Icon name="phone" className="h-4 w-4 shrink-0 text-gold" />
                    {gym.phone}
                  </a>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
