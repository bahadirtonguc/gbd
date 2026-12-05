// A dashboard panel in GBD style.
export function Card({
  title,
  action,
  children,
  className = "",
  scroll = false,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  scroll?: boolean; // body scrolls inside a fixed-height card
}) {
  return (
    <section className={`flex min-w-0 flex-col rounded-xl border border-gbd-line bg-white shadow-sm ${className}`}>
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-gbd-line px-4 py-3 sm:px-5">
        <h2 className="text-sm font-bold uppercase tracking-[0.15em] text-gbd-navy">{title}</h2>
        {action && <div className="min-w-0 text-xs text-gbd-grey">{action}</div>}
      </header>
      <div className={scroll ? "min-h-0 min-w-0 flex-1 overflow-y-auto p-4 [scrollbar-width:thin] sm:p-5" : "min-w-0 flex-1 p-4 sm:p-5"}>{children}</div>
    </section>
  );
}

export function Muted({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-gbd-grey">{children}</p>;
}
