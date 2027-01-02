import type { ReactNode } from "react";

/**
 * Wraps public site pages with the marketing nav and footer. The staff ops
 * app has its own root-level layout and no longer passes through this wrapper.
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
  return (
    <>
      {nav}
      {children}
      {footer}
    </>
  );
}
