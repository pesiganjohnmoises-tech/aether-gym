"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { logoutAction } from "@/lib/ops/actions";
import type { OpsUser, Role } from "@/lib/ops/types";

const OpsShellContext = createContext(false);

type NavItem = { id: string; href: string; label: string; roles: Role[] };
type NavGroup = { title: string; items: NavItem[] };

const NAV: NavItem[] = [
  { id: "dashboard", href: "/ops/dashboard", label: "Dashboard", roles: ["owner"] },
  { id: "desk", href: "/ops/desk", label: "Desk", roles: ["owner", "attendant"] },
  { id: "coach", href: "/ops/coach", label: "Coach", roles: ["coach"] },
  { id: "members", href: "/ops/members", label: "Members", roles: ["owner"] },
  { id: "sales", href: "/ops/sales", label: "Sales", roles: ["owner"] },
  { id: "vouchers", href: "/ops/vouchers", label: "Vouchers", roles: ["owner"] },
  { id: "coaching", href: "/ops/coaching", label: "Coaching", roles: ["owner"] },
  { id: "sessions", href: "/ops/sessions", label: "Sessions", roles: ["owner"] },
  { id: "inventory", href: "/ops/inventory", label: "Inventory", roles: ["owner"] },
  { id: "expenses", href: "/ops/expenses", label: "Expenses", roles: ["owner"] },
  { id: "shifts", href: "/ops/shifts", label: "Shifts", roles: ["owner"] },
  { id: "staff", href: "/ops/staff", label: "Staff", roles: ["owner"] },
  { id: "reports", href: "/ops/reports", label: "Reports", roles: ["owner"] },
  { id: "treasury", href: "/ops/treasury", label: "Treasury", roles: ["owner"] },
  { id: "settings", href: "/ops/settings", label: "Settings", roles: ["owner"] },
  { id: "activity", href: "/ops/activity", label: "Activity", roles: ["owner"] },
];

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Daily",
    items: NAV.filter((n) => ["dashboard", "desk"].includes(n.id)),
  },
  {
    title: "Members & sales",
    items: NAV.filter((n) =>
      ["members", "sales", "vouchers", "coaching", "sessions", "inventory", "expenses"].includes(n.id),
    ),
  },
  {
    title: "Operations",
    items: NAV.filter((n) => ["shifts", "staff", "reports", "treasury"].includes(n.id)),
  },
  {
    title: "System",
    items: NAV.filter((n) => ["settings", "activity"].includes(n.id)),
  },
];

const COLLAPSE_KEY = "aether_ops_sidebar_collapsed";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

function Icon({ name }: { name: string }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  switch (name) {
    case "dashboard":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" />
          <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" />
          <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" />
          <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" />
        </svg>
      );
    case "desk":
      return (
        <svg {...common}>
          <path d="M4 10h16l-1.2-5H5.2L4 10z" />
          <path d="M5 10v10h14V10" />
          <path d="M9 20v-5h6v5" />
        </svg>
      );
    case "members":
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M4.5 20c.9-3.6 3.8-5.5 7.5-5.5s6.6 1.9 7.5 5.5" />
        </svg>
      );
    case "sales":
      return (
        <svg {...common}>
          <path d="M20.6 13.4L11 3.8H4v7l9.6 9.6a1.5 1.5 0 002.1 0l3.9-3.9a1.5 1.5 0 000-2.1z" />
          <circle cx="7.5" cy="7.5" r="1" />
        </svg>
      );
    case "vouchers":
      return (
        <svg {...common}>
          <path d="M4 8a2 2 0 0 0 0 4v4h16v-4a2 2 0 0 1 0-4V6H4v2z" />
          <path d="M9 6v12" strokeDasharray="2 2" />
        </svg>
      );
    case "coaching":
      return (
        <svg {...common}>
          <path d="M6.5 7v10M17.5 7v10M3.5 9v6M20.5 9v6M6.5 12h11" />
        </svg>
      );
    case "sessions":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M8 3v4M16 3v4M3 10h18M9 15l2 2 4-4" />
        </svg>
      );
    case "inventory":
      return (
        <svg {...common}>
          <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
          <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
        </svg>
      );
    case "expenses":
      return (
        <svg {...common}>
          <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z" />
          <path d="M9 8h6M9 12h6" />
        </svg>
      );
    case "shifts":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case "staff":
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3" />
          <path d="M2.5 20c.7-3.1 3.2-5 6.5-5s5.8 1.9 6.5 5" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M16 15c2.8.2 4.8 1.8 5.5 4.5" />
        </svg>
      );
    case "reports":
      return (
        <svg {...common}>
          <path d="M4 20V10M10 20V4M16 20v-7M2 20h20" />
        </svg>
      );
    case "treasury":
      return (
        <svg {...common}>
          <rect x="3" y="6" width="18" height="12" rx="2" />
          <circle cx="12" cy="12" r="2.5" />
          <path d="M6 10v4M18 10v4" />
        </svg>
      );
    case "settings":
      return (
        <svg {...common}>
          <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
          <circle cx="16" cy="7" r="2" />
          <circle cx="8" cy="17" r="2" />
        </svg>
      );
    case "activity":
      return (
        <svg {...common}>
          <path d="M3 12h4l2.5-6 4 12L16 12h5" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
        </svg>
      );
  }
}

function ChevronsIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {collapsed ? <path d="M13 6l6 6-6 6M5 6l6 6-6 6" /> : <path d="M11 6l-6 6 6 6M19 6l-6 6 6 6" />}
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
      <path d="M16 17l5-5-5-5M21 12H9" />
    </svg>
  );
}

export default function OpsShell({
  user,
  active,
  msg,
  error,
  children,
}: {
  user: OpsUser;
  active?: string;
  msg?: string;
  error?: string;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const nested = useContext(OpsShellContext);
  const isOwner = user.role === "owner";
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Restore the owner's sidebar choice; first visit is expanded (option A).
  useEffect(() => {
    if (!isOwner) return;
    try {
      if (window.localStorage.getItem(COLLAPSE_KEY) === "1") setCollapsed(true);
    } catch {
      /* storage unavailable */
    }
  }, [isOwner]);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // Escape closes the drawer and lock page scroll while it is open.
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [drawerOpen]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  };

  const notices = (
    <>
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
    </>
  );

  // The shared (app) layout owns the real shell; page-level wrappers only
  // contribute their notices inside it.
  if (nested) {
    return (
      <>
        {notices}
        {children}
      </>
    );
  }

  if (pathname.startsWith("/ops/members/print")) return <>{children}</>;

  const currentActive =
    active ?? (pathname.startsWith("/ops/desk") ? "desk" : pathname.split("/")[2] ?? "");

  // Attendants and coaches have one destination; keep their simple top bar.
  if (!isOwner) {
    const links = NAV.filter((n) => n.roles.includes(user.role));
    return (
      <OpsShellContext.Provider value={true}>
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
          {links.length > 1 ? (
            <nav className="ops-nav" aria-label="Ops sections">
              {links.map((n) => (
                <Link key={n.id} href={n.href} aria-current={currentActive === n.id ? "page" : undefined}>
                  {n.label}
                </Link>
              ))}
            </nav>
          ) : null}
        </header>
        <div className="ops-main">
          {notices}
          {children}
        </div>
        </div>
      </OpsShellContext.Provider>
    );
  }

  return (
    <OpsShellContext.Provider value={true}>
    <div className={`ops-shell ops-shell-v2${collapsed ? " is-collapsed" : ""}${drawerOpen ? " drawer-open" : ""}`}>
      <header className="ops-mobile-bar">
        <button
          type="button"
          className="ops-icon-btn"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          aria-expanded={drawerOpen}
        >
          <MenuIcon />
        </button>
        <Link href="/ops" className="ops-brand">
          Aether <span>Ops</span>
        </Link>
        <span className="ops-mobile-avatar" title={`${user.name} · ${user.role}`}>
          {initials(user.name)}
        </span>
      </header>

      {drawerOpen ? (
        <div className="ops-scrim" role="presentation" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
      ) : null}

      <aside className="ops-sidebar" aria-label="Owner navigation">
        <div className="ops-side-head">
          <Link href="/ops" className="ops-brand ops-brand-side" title="Aether Ops">
            <span className="ops-brand-full">
              Aether <span>Ops</span>
            </span>
            <span className="ops-brand-mark" aria-hidden="true">
              A
            </span>
          </Link>
          <button
            type="button"
            className="ops-collapse-btn"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <ChevronsIcon collapsed={collapsed} />
          </button>
        </div>

        <nav className="ops-side-nav" aria-label="Ops sections">
          {NAV_GROUPS.map((group) => (
            <div className="ops-nav-group" key={group.title}>
              <p className="ops-nav-group-title">{group.title}</p>
              {group.items.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="ops-nav-item"
                  aria-current={currentActive === item.id ? "page" : undefined}
                  aria-label={item.label}
                  title={collapsed ? item.label : undefined}
                >
                  <span className="ops-nav-icon">
                    <Icon name={item.id} />
                  </span>
                  <span className="ops-nav-label">{item.label}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="ops-side-foot">
          <div className="ops-user-card" title={`${user.name} · ${user.role}`}>
            <span className="ops-avatar" aria-hidden="true">
              {initials(user.name)}
            </span>
            <span className="ops-user-meta">
              <b>{user.name}</b>
              <small>{user.role}</small>
            </span>
          </div>
          <form action={logoutAction}>
            <button type="submit" className="ops-logout-btn" aria-label="Log out" title={collapsed ? "Log out" : undefined}>
              <LogoutIcon />
              <span className="ops-nav-label">Log out</span>
            </button>
          </form>
        </div>
      </aside>

      <div className="ops-main-col">
        <div className="ops-main">
          {notices}
          {children}
        </div>
      </div>
    </div>
    </OpsShellContext.Provider>
  );
}
