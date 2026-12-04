import Image from "next/image";
import Link from "next/link";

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
          <Link href="/admin/import" className="text-gbd-ink hover:text-gbd-blue">
            Member import
          </Link>
          <Link
            href="/login"
            className="rounded-md bg-gbd-navy px-4 py-2 text-white hover:bg-gbd-navy-dark"
          >
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}
