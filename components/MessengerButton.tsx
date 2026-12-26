"use client";

import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";

/**
 * Floating "Message us" pill fixed to the bottom-right on every public page.
 * Hidden on /admin so it doesn't sit over the management panel.
 */
export default function MessengerButton({ href }: { href: string }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;

  return (
    <a
      href={href}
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
