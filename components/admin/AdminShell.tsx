import type { ReactNode } from "react";
import Link from "next/link";
import { adminLogout } from "@/lib/admin";

const TABS = [
  { id: "content", href: "/admin/content", label: "Site Content" },
  { id: "leads", href: "/admin/leads", label: "Inquiries" },
] as const;

export default function AdminShell({
  title,
  active,
  children,
}: {
  title: ReactNode;
  active: "content" | "leads";
  children: ReactNode;
}) {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <p className="kicker">Staff Only</p>
          <h1 className="mt-2 font-display text-4xl uppercase sm:text-5xl">{title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/" target="_blank" className="btn-ghost px-4! py-2.5! text-[10px]!">
            View site <span aria-hidden="true">↗</span>
          </Link>
          <form action={adminLogout}>
            <button type="submit" className="btn-ghost px-4! py-2.5! text-[10px]!">
              Log out
            </button>
          </form>
        </div>
      </div>

      <nav aria-label="Admin sections" className="mt-8 flex flex-wrap gap-2 border-b border-white/10 pb-5">
        {TABS.map((tab) => (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={active === tab.id ? "page" : undefined}
            className={active === tab.id ? "btn-gold px-5! py-2.5! text-[10px]!" : "btn-ghost px-5! py-2.5! text-[10px]!"}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {children}
    </section>
  );
}
