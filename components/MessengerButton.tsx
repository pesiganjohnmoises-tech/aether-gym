"use client";

import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";
import { GYM } from "@/lib/content";

/**
 * Floating "Message us" pill fixed to the bottom-right on every public page.
 * Hidden on /admin so it doesn't sit over the leads inbox.
 */
export default function MessengerButton() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;

  return (
    <a
      href={GYM.messenger}
      target="_blank"
      rel="noreferrer"
      aria-label="Message us on Messenger (opens in a new tab)"
      className="floating-messenger"
    >
      <span className="floating-messenger-badge">
        <Icon name="messenger" className="h-4 w-4" />
      </span>
      <span>Message us</span>
    </a>
  );
}
