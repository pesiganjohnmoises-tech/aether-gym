import Link from "next/link";

const fbUrl = process.env.NEXT_PUBLIC_FACEBOOK_URL ?? "#";

export default function Footer() {
  return (
    <footer className="border-t border-line bg-ink-soft">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <div className="font-display text-2xl tracking-[0.08em] uppercase">
            Aether <span className="text-gold">Gym</span>
          </div>
          <p className="kicker mt-2 !text-gold-dim">Tagudin · Ilocos Sur</p>
          <p className="mt-4 max-w-xs text-sm text-paper/60">
            Tagudin&apos;s strength training community. Forge your strength with
            us — one rep at a time.
          </p>
        </div>

        <div>
          <h3 className="font-heading text-sm font-semibold tracking-[0.2em] uppercase text-gold">
            Explore
          </h3>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/rates" className="text-paper/70 hover:text-gold">Rates &amp; Plans</Link></li>
            <li><Link href="/about" className="text-paper/70 hover:text-gold">About the Gym</Link></li>
            <li><Link href="/join" className="text-paper/70 hover:text-gold">Join Now</Link></li>
            <li><a href={fbUrl} className="text-paper/70 hover:text-gold">Facebook Page</a></li>
          </ul>
        </div>

        <div>
          <h3 className="font-heading text-sm font-semibold tracking-[0.2em] uppercase text-gold">
            Legal
          </h3>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/terms" className="text-paper/70 hover:text-gold">Terms of Service</Link></li>
            <li><Link href="/privacy" className="text-paper/70 hover:text-gold">Privacy Policy</Link></li>
          </ul>
          <p className="mt-6 font-mono text-xs text-paper/40">
            © 2026 Aether Gym Tagudin
          </p>
        </div>
      </div>
    </footer>
  );
}
