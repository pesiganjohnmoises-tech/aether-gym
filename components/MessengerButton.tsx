"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { track } from "@vercel/analytics";
import Icon from "@/components/Icon";

/**
 * Compact Messenger shortcut on public pages. It stays out of the opening view
 * and hides while any section marked `data-hide-messenger` (hero, contact, CTA
 * bands, footer) is on screen so it never competes with or covers primary actions.
 */
export default function MessengerButton({ href }: { href: string }) {
  const pathname = usePathname();
  const pathHidden = Boolean(pathname?.startsWith("/admin") || pathname?.startsWith("/join"));
  const [pastOpening, setPastOpening] = useState(false);
  const [ctaInView, setCtaInView] = useState(false);

  useEffect(() => {
    if (pathHidden) {
      setPastOpening(false);
      setCtaInView(false);
      return;
    }
    setCtaInView(false);

    const updateScroll = () => setPastOpening(window.scrollY > Math.min(window.innerHeight * 0.75, 560));
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });

    const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-hide-messenger]"));
    if (targets.length === 0 || typeof IntersectionObserver === "undefined") {
      setCtaInView(false);
      return () => window.removeEventListener("scroll", updateScroll);
    }

    const visible = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        }
        setCtaInView(visible.size > 0);
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.02 },
    );
    targets.forEach((target) => observer.observe(target));
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", updateScroll);
    };
  }, [pathHidden, pathname]);

  if (pathHidden) return null;
  const hidden = !pastOpening || ctaInView;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Message us on Messenger (opens in a new tab)"
      title="Message us on Messenger"
      aria-hidden={hidden || undefined}
      className={`floating-messenger${hidden ? " is-hidden" : ""}`}
      inert={hidden}
      tabIndex={hidden ? -1 : undefined}
      onClick={() => track("messenger_click", { source: "floating_button" })}
    >
      <Icon name="messenger" className="h-5 w-5" />
    </a>
  );
}
