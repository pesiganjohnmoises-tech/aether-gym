"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MENU_EVENT, type MenuEventDetail } from "@/lib/ui-events";

export default function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  // Lenis smooth scroll, driven by the GSAP ticker so ScrollTrigger stays in sync.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      anchors: true,
    });
    lenisRef.current = lenis;

    lenis.on("scroll", ScrollTrigger.update);
    const onMenuToggle = (event: Event) => {
      const isOpen = (event as CustomEvent<MenuEventDetail>).detail?.open;
      if (isOpen) lenis.stop();
      else lenis.start();
    };
    window.addEventListener(MENU_EVENT, onMenuToggle);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      window.removeEventListener(MENU_EVENT, onMenuToggle);
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // On route change, start each new page at the top (hash links keep their target)
  // and rebuild the nav scroll-progress bar for the new page length.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    if (!window.location.hash) lenisRef.current?.scrollTo(0, { immediate: true });

    const bar = document.querySelector<HTMLElement>("[data-scroll-progress]");
    let tween: gsap.core.Tween | undefined;
    if (bar) {
      tween = gsap.fromTo(
        bar,
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: "none",
          scrollTrigger: { start: 0, end: "max", scrub: 0.3, invalidateOnRefresh: true },
        },
      );
    }

    const refresh = () => ScrollTrigger.refresh();
    const timeout = window.setTimeout(refresh, 250);
    return () => {
      window.clearTimeout(timeout);
      tween?.scrollTrigger?.kill();
      tween?.kill();
    };
  }, [pathname]);

  return null;
}
