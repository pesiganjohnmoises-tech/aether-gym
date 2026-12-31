import Link from "next/link";
import type { ReactNode } from "react";
import { logoutAction } from "@/lib/ops/actions";
import type { OpsUser, Role } from "@/lib/ops/types";

const NAV: { id: string; href: string; label: string; roles: Role[] }[] = [
  { id: "dashboard", href: "/ops/dashboard", label: "Dashboard", roles: ["owner"] },
  { id: "desk", href: "/ops/desk", label: "Desk", roles: ["owner", "attendant"] },
  { id: "coach", href: "/ops/coach", label: "Coach", roles: ["coach"] },
  { id: "members", href: "/ops/members", label: "Members", roles: ["owner"] },
  { id: "sales", href: "/ops/sales", label: "Sales", roles: ["owner"] },
  { id: "coaching", href: "/ops/coaching", label: "Coaching", roles: ["owner"] },
  { id: "sessions", href: "/ops/sessions", label: "Sessions", roles: ["owner"] },
  { id: "expenses", href: "/ops/expenses", label: "Expenses", roles: ["owner"] },
  { id: "inventory", href: "/ops/inventory", label: "Inventory", roles: ["owner"] },
  { id: "shifts", href: "/ops/shifts", label: "Shifts", roles: ["owner"] },
  { id: "staff", href: "/ops/staff", label: "Staff", roles: ["owner"] },
  { id: "reports", href: "/ops/reports", label: "Reports", roles: ["owner"] },
  { id: "settings", href: "/ops/settings", label: "Settings", roles: ["owner"] },
  { id: "activity", href: "/ops/activity", label: "Activity", roles: ["owner"] },
];

export default function OpsShell({
  user,
  active,
  msg,
  error,
  children,
}: {
  user: OpsUser;
  active: string;
  msg?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="ops-shell">
      <header className="ops-top">
        <div className="ops-top-inner">
          <Link href="/ops" className="ops-brand">
            Aether <span>Ops</span>
          </Link>
          <div className="ops-who">
            <span>
              {user.name} · {user.role}
            </span>
            <form action={logoutAction}>
              <button type="submit" className="ops-btn ops-btn-sm">
                Log out
              </button>
            </form>
          </div>
        </div>
        <nav className="ops-nav" aria-label="Ops sections">
          {NAV.filter((n) => n.roles.includes(user.role)).map((n) => (
            <Link key={n.id} href={n.href} aria-current={active === n.id ? "page" : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <div className="ops-main">
        {msg ? (
          <p className="ops-notice ops-notice-ok" role="status">
            {msg}
          </p>
        ) : null}
        {error ? (
          <p className="ops-notice ops-notice-err" role="alert">
            {error}
          </p>
        ) : null}
        {children}
      </div>
    </div>
  );
}
