"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavLink = { href: string; label: string; hint?: string };
export type NavGroup = { label: string; sections: { title: string; items: NavLink[] }[] };
export type NavItem = NavLink | NavGroup;

const isGroup = (i: NavItem): i is NavGroup => "sections" in i;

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

const tabClass = (active: boolean) =>
  `whitespace-nowrap border-b-2 px-3 py-3 text-xs font-bold uppercase tracking-[0.12em] ${
    active ? "border-gbd-navy text-gbd-navy" : "border-transparent text-gbd-grey hover:text-gbd-navy"
  }`;

function NavBar({ items, tone = "navy", path }: { items: NavItem[]; tone?: "navy" | "gold"; path: string }) {
  const first = items.find((i): i is NavLink => !isGroup(i))?.href;
  const isActive = (href: string) => href === path || (href !== first && path.startsWith(href));
  return (
    <nav className={`relative z-30 hidden border-b md:block border-gbd-line ${tone === "navy" ? "bg-gbd-mist/60" : "bg-amber-50"}`}>
      <div className="mx-auto flex max-w-7xl flex-wrap gap-x-1 px-6">
        {items.map((i) =>
          isGroup(i) ? (
            <Dropdown key={i.label} group={i} path={path} isActive={isActive} />
          ) : (
            <Link key={i.href} href={i.href} className={tabClass(isActive(i.href))}>
              {i.label}
            </Link>
          ),
        )}
      </div>
    </nav>
  );
}

function Dropdown({ group, path, isActive }: { group: NavGroup; path: string; isActive: (href: string) => boolean }) {
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(path);
  const ref = useRef<HTMLDivElement>(null);
  const links = group.sections.flatMap((s) => s.items);
  const current = links.find((l) => isActive(l.href));

  // Close after navigating, and on a click outside or Escape.
  if (open && openedAt !== path) {
    setOpen(false);
    setOpenedAt(path);
  }
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => {
          setOpen((o) => !o);
          setOpenedAt(path);
        }}
        className={`${tabClass(!!current)} flex items-center gap-1.5`}
      >
        {group.label}
        {current && <span className="font-semibold normal-case tracking-normal text-gbd-blue">· {current.label}</span>}
        <svg viewBox="0 0 12 12" className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden>
          <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>
      {open && (
        <div className="absolute left-0 top-full z-40 mt-px grid w-[min(92vw,560px)] gap-4 rounded-b-xl border border-gbd-line bg-white p-4 shadow-xl sm:grid-cols-2">
          {group.sections.map((s) => (
            <div key={s.title}>
              <p className="mb-1 px-2 text-[10px] font-bold uppercase tracking-[0.2em] text-gbd-gold">{s.title}</p>
              <ul>
                {s.items.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={() => setOpen(false)}
                      className={`block rounded-md px-2 py-1.5 hover:bg-gbd-mist ${isActive(l.href) ? "bg-gbd-mist" : ""}`}
                    >
                      <span className="block text-sm font-semibold text-gbd-navy">{l.label}</span>
                      {l.hint && <span className="block text-xs text-gbd-grey">{l.hint}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export const PORTAL_NAV: NavItem[] = [
  { href: "/portal", label: "Ana sayfa" },
  { href: "/portal/directory", label: "Üye rehberi" },
  { href: "/portal/companies", label: "Şirketler" },
  { href: "/portal/cv-bank", label: "CV bankası" },
  { href: "/portal/announcements", label: "Duyurular" },
  {
    label: "Araçlar",
    sections: [
      {
        title: "Canlı veriler",
        items: [
          { href: "/portal/ais", label: "Canlı AIS", hint: "Türk sularında gemi konumları" },
          { href: "/portal/weather", label: "Hava durumu", hint: "Windy haritası ve liman hava durumu" },
          { href: "/portal/markets", label: "Piyasalar ve haberler", hint: "Döviz, navlun endeksleri, denizcilik haberleri" },
          { href: "/portal/bunkers", label: "Bunker fiyatları", hint: "VLSFO, HSFO, MGO ve maliyet hesabı" },
        ],
      },
      {
        title: "Başvuru",
        items: [
          { href: "/portal/ports", label: "Türk limanları", hint: "Etkileşimli liman haritası" },
          { href: "/portal/distances", label: "Liman mesafeleri", hint: "Deniz rotaları ve sefer günleri" },
          { href: "/portal/vessel-types", label: "Gemi boyutları", hint: "Capesize'dan VLCC'ye, kanal sınırları" },
          { href: "/portal/glossary", label: "Kısaltmalar", hint: "Kiralama ve denizcilik terimleri" },
          { href: "/portal/incoterms", label: "Incoterms 2020", hint: "Kim öder, risk kimde" },
        ],
      },
    ],
  },
  { href: "/portal/membership", label: "Üyeliğim" },
  { href: "/portal/profile", label: "Profilim" },
];

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Genel bakış" },
  { href: "/admin/members", label: "Üyeler" },
  { href: "/admin/companies", label: "Şirketler" },
  { href: "/admin/import", label: "Üye aktarımı" },
  { href: "/admin/dues", label: "Aidatlar" },
  {
    label: "İçerik",
    sections: [
      {
        title: "Yayın",
        items: [
          { href: "/admin/announcements", label: "Duyurular" },
          { href: "/admin/events", label: "Etkinlikler" },
        ],
      },
      {
        title: "Piyasa verileri",
        items: [
          { href: "/admin/market", label: "Navlun endeksleri" },
          { href: "/admin/bunkers", label: "Bunker fiyatları" },
        ],
      },
    ],
  },
  { href: "/portal", label: "Üye portalı" },
];
