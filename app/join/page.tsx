import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
import Reveal from "@/components/Reveal";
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
    <section className="relative overflow-hidden py-16 sm:py-24">
      <div className="hero-grid pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -left-32 top-40 h-96 w-96 rounded-full bg-gold/8 blur-[120px]" />
      <div className="site-container relative grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="kicker hero-enter">Your strongest chapter starts here</p>
          <h1 className="hero-enter hero-enter-delay-1 mt-6 font-display text-[clamp(4rem,7vw,6.8rem)] uppercase leading-[0.88]">Let&apos;s get<br /><span className="text-gold">to work.</span></h1>
          <p className="hero-enter hero-enter-delay-2 mt-6 max-w-md text-lg leading-8 text-paper/55">Tell us a little about yourself and what you want to achieve. The Aether team will get back to you within the day.</p>

          <div className="hero-enter hero-enter-delay-3 mt-9 space-y-5 border-y border-white/10 py-7">
            <div className="flex gap-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center border border-gold/25 text-gold"><Icon name="check" className="h-4 w-4" /></span><div><h2 className="text-sm font-semibold uppercase tracking-wide">No pressure, no commitment</h2><p className="mt-1 text-sm leading-6 text-paper/45">An inquiry is simply the first conversation.</p></div></div>
            <div className="flex gap-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center border border-gold/25 text-gold"><Icon name="coach" className="h-4 w-4" /></span><div><h2 className="text-sm font-semibold uppercase tracking-wide">A plan that fits you</h2><p className="mt-1 text-sm leading-6 text-paper/45">Membership, walk-in, or personal coaching.</p></div></div>
            <div className="flex gap-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center border border-gold/25 text-gold"><Icon name="users" className="h-4 w-4" /></span><div><h2 className="text-sm font-semibold uppercase tracking-wide">A community in your corner</h2><p className="mt-1 text-sm leading-6 text-paper/45">Every level is welcome on our training floor.</p></div></div>
          </div>

          <div className="mt-7 space-y-4 text-sm text-paper/45">
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-gold">Prefer email?</p>
              <a href={`mailto:${gym.email}`} className="mt-1 inline-flex items-center gap-2 break-all py-1.5 transition-colors hover:text-gold"><Icon name="mail" className="h-4 w-4 shrink-0" />{gym.email}</a>
            </div>
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-gold">Prefer to chat?</p>
              <a href={gym.messenger} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-2 py-1.5 transition-colors hover:text-gold"><Icon name="messenger" className="h-4 w-4 shrink-0" />Message us on Messenger</a>
            </div>
            {gym.phone && (
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-gold">Prefer to call?</p>
                <a href={telLink(gym.phone)} className="mt-1 inline-flex items-center gap-2 py-1.5 transition-colors hover:text-gold"><Icon name="phone" className="h-4 w-4 shrink-0" />{gym.phone}</a>
              </div>
            )}
          </div>
        </div>

        <Reveal delay={120}>
          {submitted ? (
            <div className="card relative overflow-hidden p-8 text-center sm:p-12">
              <div className="absolute inset-x-0 top-0 h-1 bg-gold" />
              <div className="mx-auto flex h-20 w-20 items-center justify-center border border-gold/40 bg-gold/10 text-gold"><Icon name="check" className="h-9 w-9" /></div>
              <p className="kicker mt-8">Inquiry received</p>
              <h2 className="mt-5 font-display text-5xl uppercase sm:text-6xl">Salamat!<br /><span className="text-gold">We&apos;ll talk soon.</span></h2>
              <p className="mx-auto mt-5 max-w-md text-lg leading-8 text-paper/60">We received your inquiry and will contact you within the day. Until then, get ready to forge your strength.</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3"><Link href="/" className="btn-gold">Back to home</Link><Link href="/about#coaches" className="btn-ghost">Meet the coaches</Link></div>
            </div>
          ) : (
            <form action={submitLead} className="card p-6 sm:p-9">
              <div aria-hidden="true" className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
                <label htmlFor="company">Company</label>
                <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" />
              </div>

              <div className="mb-8 flex items-center justify-between gap-4 border-b border-white/10 pb-6">
                <div><p className="font-mono text-[9px] uppercase tracking-[0.18em] text-gold">Membership inquiry</p><h2 className="mt-2 font-heading text-2xl font-semibold uppercase">Start your journey</h2></div>
                <span className="hidden font-display text-5xl text-white/5 sm:block">01</span>
              </div>

              {error && <p role="alert" className="mb-6 border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm leading-6 text-red-300">{errorMessages[error] ?? "Please check your details and try again."}</p>}

              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className="mb-2 block font-mono text-[9px] uppercase tracking-[0.16em] text-paper/55">Full name <span className="text-gold">*</span></label>
                  <input id="name" name="name" type="text" autoComplete="name" required maxLength={120} placeholder="Juan Dela Cruz" className="field" />
                </div>
                <div>
                  <label htmlFor="phone" className="mb-2 block font-mono text-[9px] uppercase tracking-[0.16em] text-paper/55">Mobile number <span className="text-gold">*</span></label>
                  <input id="phone" name="phone" type="tel" autoComplete="tel" required maxLength={30} placeholder="09XX XXX XXXX" className="field" />
                </div>
              </div>

              <div className="mt-6">
                <label htmlFor="email" className="mb-2 block font-mono text-[9px] uppercase tracking-[0.16em] text-paper/55">Email <span className="font-normal text-paper/50">(optional)</span></label>
                <input id="email" name="email" type="email" autoComplete="email" maxLength={120} placeholder="you@example.com" className="field" />
              </div>

              <div className="mt-6">
                <label htmlFor="interest" className="mb-2 block font-mono text-[9px] uppercase tracking-[0.16em] text-paper/55">I&apos;m interested in <span className="text-gold">*</span></label>
                <select id="interest" name="interest" required className="field" defaultValue={selectedPlan}>
                  <option value="" disabled>Choose your way to start…</option>
                  <optgroup label="Open gym">
                    {openGymInterests.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </optgroup>
                  <optgroup label="Personal coaching">
                    {coachingInterests.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </optgroup>
                </select>
              </div>

              <div className="mt-6">
                <label htmlFor="message" className="mb-2 block font-mono text-[9px] uppercase tracking-[0.16em] text-paper/55">Your goal or question <span className="font-normal text-paper/50">(optional)</span></label>
                <textarea id="message" name="message" rows={5} maxLength={1000} defaultValue={initialMessage} placeholder="Tell us about your goals, experience, preferred coach, or training schedule…" className="field" />
              </div>

              <SubmitButton>Send my inquiry</SubmitButton>
              <p className="mt-4 text-center text-[11px] leading-5 tracking-[0.02em] text-paper/50">By submitting, you agree that our team may contact you about your inquiry. Your details stay private.</p>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}
