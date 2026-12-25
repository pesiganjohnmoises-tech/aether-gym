import Link from "next/link";

const links = [
  { href: "/rates", label: "Rates" },
  { href: "/about", label: "About" },
  { href: "#contact", label: "Contact" },
];

export default function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-ink/90 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <span className="font-display text-xl tracking-[0.08em] uppercase leading-none">
            Aether <span className="text-gold">Gym</span>
          </span>
        </Link>

        {/* Desktop links */}
        <div className="hidden items-center gap-8 sm:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="font-heading text-sm font-medium tracking-[0.14em] uppercase text-paper/80 transition-colors hover:text-gold"
            >
              {l.label}
            </Link>
          ))}
          <Link href="/join" className="btn-gold py-2! px-5!">
            Join Now
          </Link>
        </div>

        {/* Mobile menu — CSS-only, zero client JS */}
        <details className="relative sm:hidden">
          <summary className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded border border-line text-gold [&::-webkit-details-marker]:hidden">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M3 6h18M3 12h18M3 18h18" />
            </svg>
          </summary>
          <div className="absolute right-0 top-11 w-48 card p-2 shadow-xl">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="block rounded px-3 py-2 font-heading text-sm tracking-[0.14em] uppercase text-paper/80 hover:bg-ink-soft hover:text-gold"
              >
                {l.label}
              </Link>
            ))}
            <Link href="/join" className="btn-gold mt-2 w-full py-2!">
              Join Now
            </Link>
          </div>
        </details>
      </nav>
    </header>
  );
}
