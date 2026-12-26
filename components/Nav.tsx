"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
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

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-ink/80 backdrop-blur-xl">
      <nav className="site-container flex h-[72px] items-center justify-between gap-4" aria-label="Main navigation">
        <Link href="/" className="group flex items-center gap-3" onClick={() => setOpen(false)}>
          <Image
            src="/images/aether-logo.webp"
            alt=""
            width={500}
            height={500}
            sizes="52px"
            className="h-11 w-11 object-contain transition-transform duration-300 group-hover:scale-105 sm:h-12 sm:w-12"
            preload
          />
          <span className="border-l border-white/15 pl-3 font-display text-lg uppercase leading-[0.9] tracking-[0.09em] sm:text-xl">
            Aether <span className="text-gold">Gym</span>
            <span className="mt-1 block font-mono text-[8px] font-normal tracking-[0.28em] text-paper/45">Tagudin · Ilocos Sur</span>
          </span>
        </Link>

        <div className="hidden items-center gap-6 lg:flex xl:gap-7">
          {links.map((link, index) => {
            const active = link.href.startsWith(pathname) && pathname !== "/";
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`nav-link ${active ? "text-gold" : "text-paper/70"}`}
              >
                <span className="font-mono text-[9px] tracking-normal text-gold/60">0{index + 1}</span>
                {link.label}
              </Link>
            );
          })}
          <OpenStatus schedule={schedule} className="hidden xl:inline-flex" />
          <Link href="/join" className="btn-gold ml-1 px-5! py-3!">
            Join the gym
          </Link>
        </div>

        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center border border-white/15 text-gold transition-colors hover:bg-white/5 lg:hidden"
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="relative block h-4 w-5">
            <span className={`absolute left-0 top-0 h-px w-5 bg-current transition-transform duration-300 ${open ? "translate-y-[7px] rotate-45" : ""}`} />
            <span className={`absolute left-0 top-[7px] h-px w-5 bg-current transition-opacity ${open ? "opacity-0" : ""}`} />
            <span className={`absolute left-0 top-[14px] h-px w-5 bg-current transition-transform duration-300 ${open ? "-translate-y-[7px] -rotate-45" : ""}`} />
          </span>
        </button>
      </nav>

      {open && (
        <div id="mobile-navigation" className="mobile-menu absolute inset-x-0 top-full border-b border-gold/20 bg-ink-soft/98 px-5 py-6 shadow-2xl backdrop-blur-xl lg:hidden">
          <div className="mx-auto flex max-w-lg flex-col">
            <OpenStatus schedule={schedule} className="mb-4 self-start" />
            {links.map((link, index) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between border-b border-white/8 py-4 font-heading text-lg uppercase tracking-[0.14em] text-paper/85 transition-colors hover:text-gold"
              >
                {link.label}
                <span className="font-mono text-[10px] text-gold/60">0{index + 1}</span>
              </Link>
            ))}
            <Link href="/join" className="btn-gold mt-6 w-full" onClick={() => setOpen(false)}>
              Join the gym
            </Link>
          </div>
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 h-[2px] overflow-hidden" aria-hidden="true">
        <span data-scroll-progress className="scroll-progress" />
      </div>
    </header>
  );
}
