import Image from "next/image";
import Link from "next/link";
import { AuthNav } from "@/components/auth-nav";

export function SiteHeader() {
  return (
    <header className="border-b border-gbd-line bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-6 py-3">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/gbd-logo.webp" alt="GBD logo" width={52} height={55} priority />
          <span className="leading-tight">
            <span className="block text-lg font-bold tracking-wide text-gbd-navy">GBD</span>
            <span className="block text-xs font-semibold uppercase tracking-[0.15em] text-gbd-blue">
              Member Portal
            </span>
          </span>
        </Link>
        <nav className="ml-auto flex items-center gap-6 text-sm font-semibold uppercase tracking-wide">
          <AuthNav />
        </nav>
      </div>
    </header>
  );
}
