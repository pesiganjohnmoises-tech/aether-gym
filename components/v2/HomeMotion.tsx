"use client";

import { useEffect } from "react";

/**
 * Adds the reveal class only after hydration so the page is fully readable
 * without JavaScript. Also supplies a small hero scroll offset for parallax.
 */
export default function HomeMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".v2-home");
    if (!root) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    root.classList.add("v2-motion-ready");

    let frame = 0;
    const updateHeroShift = () => {
      frame = 0;
      const y = Math.min(window.scrollY, window.innerHeight * 1.2);
      root.style.setProperty("--v2-hero-shift", `${(y * 0.06).toFixed(2)}px`);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(updateHeroShift);
    };
    updateHeroShift();
    window.addEventListener("scroll", onScroll, { passive: true });

    const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    let observer: IntersectionObserver | undefined;

    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-inview");
              observer?.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.12, rootMargin: "0px 0px -7% 0px" },
      );
      targets.forEach((target) => observer?.observe(target));
    } else {
      targets.forEach((target) => target.classList.add("is-inview"));
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      targets.forEach((target) => target.classList.remove("is-inview"));
      root.classList.remove("v2-motion-ready");
      root.style.removeProperty("--v2-hero-shift");
    };
  }, []);

  return null;
}
