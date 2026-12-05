"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAccess } from "@/lib/access";
import { createClient } from "@/lib/supabase/client";
import { ADMIN_NAV, PORTAL_NAV, type NavItem, type NavLink } from "@/components/portal-nav";

// Phone navigation: a menu drawer opened from the header (or the tab bar's
// "Menü" button) and a bottom tab bar in the member portal.

const OPEN_EVENT = "gbd:open-menu";
export const openMobileMenu = () => window.dispatchEvent(new Event(OPEN_EVENT));

function flatten(items: NavItem[]): { title?: string; links: NavLink[] }[] {
  const out: { title?: string; links: NavLink[] }[] = [{ links: [] }];
  for (const i of items) {
    if ("sections" in i) for (const s of i.sections) out.push({ title: s.title, links: s.items });
    else out[0].links.push(i);
  }
  return out;
}

export function MenuButton() {
  return (
    <button
      type="button"
      onClick={openMobileMenu}
      aria-label="Menüyü aç"
      className="ml-auto flex h-10 w-10 items-center justify-center rounded-md border border-gbd-line text-gbd-navy md:hidden"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
        <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  );
}

export function MobileMenu() {
  return (
    <Suspense fallback={null}>
      <Drawer />
    </Suspense>
  );
}

function Drawer() {
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const path = usePathname();
  const state = useAccess();
  const router = useRouter();

  // Close after navigating.
  if (open && openedAt !== path) {
    setOpen(false);
    setOpenedAt(path);
  }

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      setOpenedAt(window.location.pathname);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener(OPEN_EVENT, onOpen);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, onOpen);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  if (!open) return null;

  const signedIn = state.status === "signed-in";
  const isAdmin = signedIn && state.access.is_admin;
  const linkClass = (href: string) =>
    `block rounded-md px-3 py-2.5 text-[15px] font-semibold ${
      path === href ? "bg-gbd-mist text-gbd-navy" : "text-gbd-ink hover:bg-gbd-mist"
    }`;

  async function signOut() {
    await createClient().auth.signOut();
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menü">
      <button type="button" aria-label="Menüyü kapat" onClick={() => setOpen(false)} className="absolute inset-0 bg-gbd-navy/40" />
      <div className="absolute inset-y-0 right-0 flex w-[85vw] max-w-sm flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gbd-line px-4 py-3">
          <span className="text-sm font-bold uppercase tracking-[0.15em] text-gbd-navy">Menü</span>
          <button type="button" onClick={() => setOpen(false)} aria-label="Kapat" className="flex h-10 w-10 items-center justify-center text-2xl text-gbd-grey">
            &times;
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {!signedIn ? (
            <div className="space-y-1">
              <Link href="/login" className={linkClass("/login")}>
                Üye girişi
              </Link>
              <Link href="/register" className={linkClass("/register")}>
                Hesap oluştur
              </Link>
            </div>
          ) : (
            <>
              {flatten(PORTAL_NAV).map((s, i) => (
                <div key={i} className="mb-3">
                  {s.title && <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.2em] text-gbd-gold">{s.title}</p>}
                  {s.links.map((l) => (
                    <Link key={l.href} href={l.href} className={linkClass(l.href)}>
                      {l.label}
                    </Link>
                  ))}
                </div>
              ))}
              {isAdmin && (
                <div className="mb-3 rounded-lg bg-amber-50 py-1">
                  <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.2em] text-gbd-gold">Yönetim</p>
                  {flatten(ADMIN_NAV)
                    .flatMap((s) => s.links)
                    .filter((l) => l.href !== "/portal")
                    .map((l) => (
                      <Link key={l.href} href={l.href} className={linkClass(l.href)}>
                        {l.label}
                      </Link>
                    ))}
                </div>
              )}
              <button type="button" onClick={signOut} className="mt-2 w-full rounded-md bg-gbd-navy px-4 py-3 text-sm font-bold uppercase tracking-wide text-white">
                Çıkış
              </button>
            </>
          )}
        </nav>
      </div>
    </div>
  );
}

const TABS = [
  { href: "/portal", label: "Ana sayfa", d: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/portal/directory", label: "Rehber", d: "M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM4 21c1-4 4.5-6 8-6s7 2 8 6" },
  { href: "/portal/companies", label: "Şirketler", d: "M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 10h4a1 1 0 0 1 1 1v10M8 8h3M8 12h3M8 16h3M3 21h18" },
  { href: "/portal/markets", label: "Piyasa", d: "M4 19h16M6 16l4-5 3 3 5-7" },
];

export function MobileTabBar() {
  return (
    <Suspense fallback={null}>
      <TabBar />
    </Suspense>
  );
}

function TabBar() {
  const path = usePathname();
  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-gbd-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="grid grid-cols-5">
          {TABS.map((t) => {
            const active = t.href === "/portal" ? path === "/portal" : path.startsWith(t.href);
            return (
              <Link key={t.href} href={t.href} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${active ? "text-gbd-navy" : "text-gbd-grey"}`}>
                <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden>
                  <path d={t.d} fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.7} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {t.label}
              </Link>
            );
          })}
          <button type="button" onClick={openMobileMenu} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold text-gbd-grey">
            <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden>
              <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            Menü
          </button>
        </div>
      </nav>
    </>
  );
}
