"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";

const links = [
  { href: "#floor", label: "The floor" },
  { href: "#coaches", label: "Coaches" },
  { href: "#week", label: "Hours" },
  { href: "#rates", label: "Rates" },
  { href: "#shakes", label: "Fuel bar" },
  { href: "#visit", label: "Visit" },
];

export default function V2Nav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  const openRef = useRef(open);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const prefix = (pathname ?? "/") === "/" ? "" : "/";
  openRef.current = open;

  useEffect(() => {
    lastY.current = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setScrolled(y > 24);

      if (!openRef.current) {
        const delta = y - lastY.current;
        if (y > 180 && delta > 6) setHidden(true);
        else if (delta < -6 || y < 120) setHidden(false);
      }

      lastY.current = y;
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    setHidden(false);
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    const main = document.getElementById("main-content");
    const footer = document.querySelector(".v2-footer");
    const skipLink = document.querySelector(".v2-skip");

    root.style.overflow = "hidden";
    main?.setAttribute("inert", "");
    footer?.setAttribute("inert", "");
    skipLink?.setAttribute("inert", "");

    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    if (desktop.matches) setOpen(false);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        window.requestAnimationFrame(() => toggleRef.current?.focus());
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      root.style.overflow = previousOverflow;
      main?.removeAttribute("inert");
      footer?.removeAttribute("inert");
      skipLink?.removeAttribute("inert");
      desktop.removeEventListener("change", closeOnDesktop);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <header
        className={`v2-nav${scrolled ? " is-solid" : ""}${hidden ? " is-hidden" : ""}${open ? " is-open" : ""}`}
        inert={hidden && !open ? true : undefined}
      >
        <div className="v2-wrap v2-nav__inner">
          <a
            href={`${prefix}#top`}
            className="v2-nav__brand"
            aria-label="Aether Gym — back to top"
            onClick={() => setOpen(false)}
          >
            <Image
              src="/images/aether-logo.webp"
              alt=""
              width={500}
              height={500}
              sizes="44px"
              className="v2-nav__logo"
              preload
            />
            <span className="v2-nav__wordmark">
              Aether <span>Gym</span>
            </span>
          </a>

          <nav className="v2-nav__links" aria-label="Homepage sections">
            {links.map((link) => (
              <a key={link.href} href={`${prefix}${link.href}`} className="v2-nav__link">
                {link.label}
              </a>
            ))}
          </nav>

          <div className="v2-nav__actions">
            <a href={`${prefix}#visit`} className="v2-btn v2-btn--gold v2-nav__cta">
              Start training
            </a>
            <button
              ref={toggleRef}
              type="button"
              className="v2-nav__toggle"
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={open}
              aria-controls="v2-mobile-nav"
              onClick={() => setOpen((value) => !value)}
            >
              <span className="v2-nav__toggle-box" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div id="v2-mobile-nav" className="v2-mobile">
          <nav className="v2-wrap v2-mobile__inner" aria-label="Homepage sections">
            <p className="v2-kicker">Aether Gym · Tagudin</p>
            <div className="v2-mobile__links">
              {links.map((link, index) => (
                <a
                  key={link.href}
                  href={`${prefix}${link.href}`}
                  className="v2-mobile__link"
                  onClick={() => setOpen(false)}
                >
                  <span className="v2-mono">{String(index + 1).padStart(2, "0")}</span>
                  {link.label}
                </a>
              ))}
            </div>
            <a
              href={`${prefix}#visit`}
              className="v2-btn v2-btn--gold v2-mobile__cta"
              onClick={() => setOpen(false)}
            >
              Start training
            </a>
            <p className="v2-mobile__note">Walk-ins welcome during open hours. No sign-up fees.</p>
          </nav>
        </div>
      )}
    </>
  );
}
