"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import OpenStatus from "@/components/OpenStatus";
import type { ScheduleDay } from "@/lib/content";

const links = [
  { href: "/rates", label: "Rates" },
  { href: "/about#coaches", label: "Coaches" },
  { href: "/#shakes", label: "Shakes" },
  { href: "/#contact", label: "Contact" },
];

export default function Nav({ schedule }: { schedule: ScheduleDay[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // While the mobile menu is open: lock page scroll, close on an outside
  // pointer press, and close automatically if the viewport grows to desktop.
  useEffect(() => {
    if (!open) return;

    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    const closeOnOutside = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        const panel = document.getElementById("mobile-navigation");
        if (panel?.contains(event.target as Node)) return;
        setOpen(false);
      }
    };
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutside);
    desktop.addEventListener("change", closeOnDesktop);

    return () => {
      root.style.overflow = previousOverflow;
      document.removeEventListener("pointerdown", closeOnOutside);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [open]);

  const isActive = (href: string) => href.startsWith(pathname) && pathname !== "/";

  return (
    <>
      <header ref={headerRef} className="sticky top-0 z-50 border-b border-white/10 bg-ink/90 backdrop-blur-xl">
        <nav className="site-container flex h-[72px] items-center justify-between gap-4" aria-label="Main navigation">
          <Link href="/" className="group flex items-center gap-3" onClick={() => setOpen(false)}>
            <Image
              src="/images/aether-logo.webp"
              alt=""
              width={500}
              height={500}
              sizes="48px"
              className="h-11 w-11 object-contain sm:h-12 sm:w-12"
              preload
            />
            <span className="font-display text-xl uppercase leading-[0.9] tracking-[0.06em] sm:text-2xl">
              Aether <span className="text-gold">Gym</span>
              <span className="mt-1 block font-body text-xs font-medium normal-case leading-none tracking-[0.02em] text-paper/55">
                Tagudin, Ilocos Sur
              </span>
            </span>
          </Link>

          <div className="hidden items-center gap-6 lg:flex xl:gap-7">
            {links.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className="nav-link"
                >
                  {link.label}
                </Link>
              );
            })}
            <OpenStatus schedule={schedule} className="hidden xl:inline-flex" />
            <Link
              href="/join"
              aria-current={pathname === "/join" ? "page" : undefined}
              className="btn-gold ml-1 px-5! py-2.5!"
            >
              Start training
            </Link>
          </div>

          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-[0.2rem] border border-white/15 text-paper transition-colors hover:border-gold/60 lg:hidden"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen((value) => !value)}
          >
            <span className="relative block h-4 w-5">
              <span className={`absolute left-0 top-0 h-px w-5 bg-current transition-transform duration-200 ${open ? "translate-y-[7px] rotate-45" : ""}`} />
              <span className={`absolute left-0 top-[7px] h-px w-5 bg-current transition-opacity duration-150 ${open ? "opacity-0" : ""}`} />
              <span className={`absolute left-0 top-[14px] h-px w-5 bg-current transition-transform duration-200 ${open ? "-translate-y-[7px] -rotate-45" : ""}`} />
            </span>
          </button>
        </nav>
      </header>

      {open && (
        <div
          id="mobile-navigation"
          className="fixed inset-x-0 bottom-0 top-[72px] z-40 overflow-y-auto border-t border-white/10 bg-ink px-5 pb-10 pt-5 lg:hidden"
        >
          <div className="mx-auto flex min-h-full w-full max-w-lg flex-col">
            <OpenStatus schedule={schedule} className="mb-5 self-start" />
            {links.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={`border-b border-white/10 py-4 text-xl font-medium transition-colors hover:text-gold-light ${
                    active ? "text-gold-light" : "text-paper"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link href="/join" className="btn-gold mt-7 w-full py-4!" onClick={() => setOpen(false)}>
              Start training
            </Link>
            <p className="mt-5 text-sm leading-6 text-paper/55">
              Walk-ins are welcome during open hours. No sign-up fees.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
