import Image from "next/image";
import Link from "next/link";
import { AuthNav } from "@/components/auth-nav";
import { MenuButton, MobileMenu } from "@/components/mobile-nav";

export function SiteHeader() {
  return (
    <header className="border-b border-gbd-line bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2 sm:px-6 sm:py-3">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/gbd-logo.webp" alt="GBD logo" width={52} height={55} priority className="h-11 w-auto sm:h-[55px]" />
          <span className="leading-tight">
            <span className="block text-lg font-bold tracking-wide text-gbd-navy">GBD</span>
            <span className="block text-xs font-semibold uppercase tracking-[0.15em] text-gbd-blue">
              Üye Portalı
            </span>
          </span>
        </Link>
        <nav className="ml-auto hidden items-center gap-6 text-sm font-semibold uppercase tracking-wide md:flex">
          <AuthNav />
        </nav>
        <MenuButton />
      </div>
      <MobileMenu />
    </header>
  );
}
