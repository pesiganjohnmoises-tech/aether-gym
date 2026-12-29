import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/Icon";
import { hoursFor, type GymInfo } from "@/lib/content";
import { mapSearchLink, telLink } from "@/lib/links";

const footerLinkClass = "inline-flex py-1 text-[15px] text-paper/65 transition-colors hover:text-gold-light";
const footerHeadingClass = "text-base font-semibold text-paper";

export default function Footer({ gym }: { gym: GymInfo }) {
  const trainingHours = hoursFor(gym.schedule);
  const phoneHref = gym.phone ? telLink(gym.phone) : "";
  const mapLink = mapSearchLink(gym.address);

  return (
    <footer data-hide-messenger className="border-t border-white/10 bg-ink">
      <div className="site-container grid grid-cols-1 gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.2fr_0.65fr_1fr_0.85fr] lg:gap-12">
        <div>
          <Link href="/" className="inline-flex flex-wrap items-center gap-3">
            <Image src="/images/aether-logo.webp" alt="" width={500} height={500} sizes="64px" className="h-16 w-16 object-contain" />
            <span className="font-display text-3xl uppercase leading-none tracking-[0.06em]">
              Aether <span className="text-gold">Gym</span>
            </span>
          </Link>
          <p className="mt-5 max-w-sm text-[15px] leading-7 text-paper/65">
            Tagudin&apos;s strength training community. Show up, put in the work, and forge a stronger version of
            yourself — one rep at a time.
          </p>
          <p className="mt-4 text-sm leading-6 text-gold-light/85">{gym.motto}</p>
        </div>

        <div>
          <h2 className={footerHeadingClass}>Explore</h2>
          <ul className="mt-4 flex flex-col items-start">
            <li><Link href="/rates" className={footerLinkClass}>Rates &amp; coaching</Link></li>
            <li><Link href="/about#coaches" className={footerLinkClass}>Meet the coaches</Link></li>
            <li><Link href="/#faq" className={footerLinkClass}>FAQ</Link></li>
            <li><Link href="/#shakes" className={footerLinkClass}>Protein shakes</Link></li>
            <li><Link href="/join" className={footerLinkClass}>Start training</Link></li>
            <li><a href={gym.messenger} className={footerLinkClass} target="_blank" rel="noreferrer">Chat on Messenger</a></li>
            <li><a href={gym.facebook} className={footerLinkClass} target="_blank" rel="noreferrer">Facebook page</a></li>
          </ul>
        </div>

        <div>
          <h2 className={footerHeadingClass}>Visit</h2>
          <div className="mt-4 space-y-3 text-[15px] leading-6 text-paper/65">
            <a href={mapLink} target="_blank" rel="noreferrer" className="flex gap-3 transition-colors hover:text-gold-light">
              <Icon name="location" className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <span>{gym.address}</span>
            </a>
            <a href={`mailto:${gym.email}`} className="flex gap-3 transition-colors hover:text-gold-light">
              <Icon name="mail" className="mt-1 h-4 w-4 shrink-0 text-gold" />
              <span className="break-all">{gym.email}</span>
            </a>
            {gym.phone && (
              <a href={phoneHref} className="flex gap-3 transition-colors hover:text-gold-light">
                <Icon name="phone" className="mt-1 h-4 w-4 shrink-0 text-gold" />
                <span>{gym.phone}</span>
              </a>
            )}
          </div>
          <div className="mt-5 flex gap-5 text-sm text-paper/55">
            <Link href="/privacy" className="py-1 transition-colors hover:text-gold-light">Privacy</Link>
            <Link href="/terms" className="py-1 transition-colors hover:text-gold-light">Terms</Link>
          </div>
        </div>

        <div>
          <h2 className={footerHeadingClass}>Training hours</h2>
          <ul className="mt-4 space-y-2.5 text-[15px] leading-6">
            {trainingHours.map((row) => (
              <li key={row.days} className="flex flex-col gap-0.5 border-b border-white/8 pb-2.5">
                <span className="text-paper/55">{row.days}</span>
                <span className={row.time === "Closed" ? "text-paper/55" : "text-paper/85"}>{row.time}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/8">
        <div className="site-container flex flex-col gap-1 py-5 text-sm text-paper/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Aether Gym Tagudin</p>
          <p>Built for every lifter.</p>
        </div>
      </div>
    </footer>
  );
}
