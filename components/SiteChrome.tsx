"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/** Hides the marketing site nav/footer inside the staff ops app. */
export default function SiteChrome({ nav, footer }: { nav: ReactNode; footer: ReactNode }) {
  const pathname = usePathname() ?? "/";
  if (pathname.startsWith("/ops")) return null;
  return (
    <>
      {nav}
      {footer}
    </>
  );
}
