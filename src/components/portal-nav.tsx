"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string };

// The active tab depends on the URL, which on dynamic routes is only known at
// request time, so the highlighted version renders inside Suspense.
export function SubNav(props: { items: NavItem[]; tone?: "navy" | "gold" }) {
  return (
    <Suspense fallback={<NavBar {...props} path="" />}>
      <ActiveNav {...props} />
    </Suspense>
  );
}

function ActiveNav(props: { items: NavItem[]; tone?: "navy" | "gold" }) {
  return <NavBar {...props} path={usePathname()} />;
}

function NavBar({ items, tone = "navy", path }: { items: NavItem[]; tone?: "navy" | "gold"; path: string }) {
  return (
    <nav className={`border-b border-gbd-line ${tone === "navy" ? "bg-gbd-mist/60" : "bg-amber-50"}`}>
      <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-6">
        {items.map((i) => {
          const active = i.href === path || (i.href !== items[0].href && path.startsWith(i.href));
          return (
            <Link
              key={i.href}
              href={i.href}
              className={`whitespace-nowrap border-b-2 px-3 py-3 text-xs font-bold uppercase tracking-[0.12em] ${
                active ? "border-gbd-navy text-gbd-navy" : "border-transparent text-gbd-grey hover:text-gbd-navy"
              }`}
            >
              {i.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export const PORTAL_NAV: NavItem[] = [
  { href: "/portal", label: "Dashboard" },
  { href: "/portal/directory", label: "Member directory" },
  { href: "/portal/cv-bank", label: "CV bank" },
  { href: "/portal/ais", label: "Live AIS" },
  { href: "/portal/weather", label: "Weather" },
  { href: "/portal/markets", label: "Markets & news" },
  { href: "/portal/ports", label: "Turkish ports" },
  { href: "/portal/distances", label: "Port distances" },
  { href: "/portal/bunkers", label: "Bunkers" },
  { href: "/portal/vessel-types", label: "Vessel sizes" },
  { href: "/portal/glossary", label: "Abbreviations" },
  { href: "/portal/incoterms", label: "Incoterms" },
  { href: "/portal/membership", label: "My membership" },
  { href: "/portal/profile", label: "My profile" },
];

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/members", label: "Members" },
  { href: "/admin/import", label: "Member import" },
  { href: "/admin/announcements", label: "Announcements" },
  { href: "/admin/events", label: "Events" },
  { href: "/admin/dues", label: "Dues" },
  { href: "/admin/market", label: "Freight indices" },
  { href: "/admin/bunkers", label: "Bunker prices" },
  { href: "/portal", label: "Member portal" },
];
