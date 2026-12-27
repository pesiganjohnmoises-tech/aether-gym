import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/Icon";
import { hoursFor, type GymInfo } from "@/lib/content";
import { mapSearchLink, telLink } from "@/lib/links";

export default function Footer({ gym }: { gym: GymInfo }) {
  const trainingHours = hoursFor(gym.schedule);
  const phoneHref = gym.phone ? telLink(gym.phone) : "";
  const mapLink = mapSearchLink(gym.address);

  return (
    <footer className="relative overflow-hidden border-t border-white/8 bg-ink">
      <div className="pointer-events-none absolute -bottom-36 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-gold/8 blur-[100px]" />
      <div className="site-container relative grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.25fr_0.65fr_0.95fr_0.8fr] lg:gap-12">
        <div>
          <Link href="/" className="inline-flex items-center gap-4">
            <Image src="/images/aether-logo.webp" alt="Aether Gym" width={500} height={500} sizes="84px" className="h-20 w-20 object-contain" />
            <span className="font-display text-3xl uppercase tracking-[0.08em]">Aether <span className="text-gold">Gym</span></span>
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-7 text-paper/55">
            Tagudin&apos;s strength training community. Show up, put in the work, and forge a stronger version of yourself—one rep at a time.
          </p>
          <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.2em] text-gold/70">{gym.motto}</p>
        </div>

        <div>
          <h2 className="footer-heading">Explore</h2>
          <ul className="mt-5 space-y-1 text-sm">
            <li><Link href="/rates" className="footer-link">Rates &amp; coaching</Link></li>
            <li><Link href="/about#coaches" className="footer-link">Meet the coaches</Link></li>
            <li><Link href="/#faq" className="footer-link">FAQ</Link></li>
            <li><Link href="/#shakes" className="footer-link">Protein shakes</Link></li>
            <li><Link href="/join" className="footer-link">Join the gym</Link></li>
            <li><a href={gym.messenger} className="footer-link" target="_blank" rel="noreferrer">Chat on Messenger</a></li>
            <li><a href={gym.facebook} className="footer-link" target="_blank" rel="noreferrer">Facebook page</a></li>
          </ul>
        </div>

        <div>
          <h2 className="footer-heading">Find your way here</h2>
          <div className="mt-5 space-y-4 text-sm text-paper/60">
            <a href={mapLink} target="_blank" rel="noreferrer" className="flex gap-3 py-1 transition-colors hover:text-gold">
              <Icon name="location" className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
              <span>{gym.address}</span>
            </a>
            <a href={`mailto:${gym.email}`} className="flex items-center gap-3 py-1 transition-colors hover:text-gold">
              <Icon name="mail" className="h-5 w-5 shrink-0 text-gold" />
              <span className="break-all">{gym.email}</span>
            </a>
            {gym.phone && (
              <a href={phoneHref} className="flex items-center gap-3 py-1 transition-colors hover:text-gold">
                <Icon name="phone" className="h-5 w-5 shrink-0 text-gold" />
                <span>{gym.phone}</span>
              </a>
            )}
          </div>
          <div className="mt-6 flex gap-5 font-mono text-[10px] uppercase tracking-wider text-paper/50">
            <Link href="/privacy" className="inline-block py-1.5 hover:text-gold">Privacy</Link>
            <Link href="/terms" className="inline-block py-1.5 hover:text-gold">Terms</Link>
          </div>
        </div>

        <div>
          <h2 className="footer-heading">Training hours</h2>
          <ul className="mt-5 space-y-2.5 text-sm text-paper/60">
            {trainingHours.map((row) => (
              <li key={row.days} className="flex flex-col gap-0.5 border-b border-white/8 pb-2.5">
                <span className="text-paper/55">{row.days}</span>
                <span className={row.time === "Closed" ? "text-paper/40" : "text-paper/80"}>{row.time}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/8">
        <div className="site-container flex flex-col gap-2 py-5 font-mono text-[10px] uppercase tracking-[0.14em] text-paper/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Aether Gym Tagudin</p>
          <p className="sm:mr-48">Built for every lifter</p>
        </div>
      </div>
    </footer>
  );
}
