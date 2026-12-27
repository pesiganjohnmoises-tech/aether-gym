"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { track } from "@vercel/analytics";
import Icon from "@/components/Icon";

/**
 * Floating "Message us" pill fixed to the bottom-right on public pages.
 * Hidden on /admin (management panel) and /join (that page has its own
 * Messenger link and a submit button the pill would cover on smaller screens),
 * and while any section marked `data-hide-messenger` (contact/map, final CTAs)
 * is on screen so it never covers those primary actions.
 */
export default function MessengerButton({ href }: { href: string }) {
  const pathname = usePathname();
  const pathHidden = Boolean(pathname?.startsWith("/admin") || pathname?.startsWith("/join"));
  const [ctaInView, setCtaInView] = useState(false);

  useEffect(() => {
    if (pathHidden) {
      setCtaInView(false);
      return;
    }
    const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-hide-messenger]"));
    if (targets.length === 0 || typeof IntersectionObserver === "undefined") {
      // Pages without CTA targets (privacy, terms, 404…) must never inherit a
      // hidden state from a previous route.
      setCtaInView(false);
      return;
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
      { rootMargin: "0px 0px -15% 0px", threshold: 0.05 },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [pathHidden, pathname]);

  if (pathHidden) return null;
  const hidden = ctaInView;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Message us on Messenger (opens in a new tab)"
      aria-hidden={hidden || undefined}
      className={`floating-messenger${hidden ? " is-hidden" : ""}`}
      inert={hidden}
      tabIndex={hidden ? -1 : undefined}
      onClick={() => track("messenger_click", { source: "floating_button" })}
    >
      <span className="floating-messenger-badge">
        <Icon name="messenger" className="h-4 w-4" />
      </span>
      <span>Message us</span>
    </a>
  );
}
