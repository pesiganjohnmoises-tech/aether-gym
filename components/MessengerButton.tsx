"use client";

import { usePathname } from "next/navigation";
import { track } from "@vercel/analytics";
import Icon from "@/components/Icon";

/**
 * Floating "Message us" pill fixed to the bottom-right on public pages.
 * Hidden on /admin (management panel) and /join (that page has its own
 * Messenger link and a submit button the pill would cover on smaller screens).
 */
export default function MessengerButton({ href }: { href: string }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin") || pathname?.startsWith("/join")) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Message us on Messenger (opens in a new tab)"
      className="floating-messenger"
      onClick={() => track("messenger_click", { source: "floating_button" })}
    >
      <span className="floating-messenger-badge">
        <Icon name="messenger" className="h-4 w-4" />
      </span>
      <span>Message us</span>
    </a>
  );
}
