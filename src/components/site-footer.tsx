export function SiteFooter() {
  return (
    <footer className="mt-auto bg-gbd-navy text-white/80">
      <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 pt-6 pb-[calc(5rem+env(safe-area-inset-bottom))] text-sm sm:px-6 md:pb-6 sm:flex-row sm:justify-between">
        <span>GBD Üye Portalı</span>
        <a href="https://www.gbd.org.tr/" className="hover:text-white">
          www.gbd.org.tr
        </a>
      </div>
      <div className="h-1 bg-gbd-gold" />
    </footer>
  );
}
