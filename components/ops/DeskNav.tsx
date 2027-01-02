import Link from "next/link";

const TABS = [
  { id: "home", href: "/ops/desk", label: "Home" },
  { id: "products", href: "/ops/desk/products", label: "Products" },
  { id: "members", href: "/ops/desk/members", label: "Members" },
] as const;

export default function DeskNav({
  active,
  showEndShift = true,
}: {
  active: "home" | "products" | "members";
  showEndShift?: boolean;
}) {
  return (
    <>
      {showEndShift ? (
        <Link href="/ops/desk/end" className="desk-end-fab">
          End shift
        </Link>
      ) : null}
      <nav className="desk-nav" aria-label="Front desk">
        {TABS.map((tab) => (
          <Link key={tab.id} href={tab.href} aria-current={active === tab.id ? "page" : undefined}>
            {tab.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
