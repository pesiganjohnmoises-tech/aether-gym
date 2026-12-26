import Link from "next/link";
import Icon from "@/components/Icon";
import { getContent } from "@/lib/content-store";

export default async function NotFound() {
  const { gym } = await getContent();

  return (
    <section className="relative overflow-hidden py-20 sm:py-28">
      <div className="hero-grid pointer-events-none absolute inset-0" />
      <div className="site-container relative max-w-3xl">
        <p className="kicker">404 · Wrong turn</p>
        <h1 className="mt-6 font-display text-[clamp(3.6rem,9vw,7rem)] uppercase leading-[0.88]">
          This rep<br /><span className="text-gold">missed.</span>
        </h1>
        <p className="mt-6 max-w-lg text-lg leading-8 text-paper/60">
          The page you&apos;re looking for doesn&apos;t exist or has moved. Let&apos;s get you back to the right rack.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <Link href="/" className="btn-gold px-7! py-4!">Back to home <Icon name="arrow" className="h-4 w-4" /></Link>
          <Link href="/rates" className="btn-ghost px-7! py-4!">View rates</Link>
          <Link href="/join" className="btn-ghost px-7! py-4!">Join the gym</Link>
        </div>
        <p className="mt-9 text-sm leading-7 text-paper/55">
          Need help?{" "}
          <a href={gym.messenger} target="_blank" rel="noreferrer" className="text-gold hover:underline">Message us on Messenger</a>
          {" "}or email{" "}
          <a href={`mailto:${gym.email}`} className="break-all text-gold hover:underline">{gym.email}</a>.
        </p>
      </div>
    </section>
  );
}
