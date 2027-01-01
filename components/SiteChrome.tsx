"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * Wraps the page: shows the marketing nav/footer around the public site, and
 * hides them inside the staff ops app (the page content still renders).
 */
export default function SiteChrome({
  nav,
  footer,
  children,
}: {
  nav: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "/";
  if (pathname.startsWith("/ops")) return <>{children}</>;
  return (
    <>
      {nav}
      {children}
      {footer}
    </>
  );
}
