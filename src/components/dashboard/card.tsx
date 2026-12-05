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
    <section className={`flex flex-col rounded-xl border border-gbd-line bg-white shadow-sm ${className}`}>
      <header className="flex items-center justify-between gap-3 border-b border-gbd-line px-5 py-3">
        <h2 className="text-sm font-bold uppercase tracking-[0.15em] text-gbd-navy">{title}</h2>
        {action && <div className="text-xs text-gbd-grey">{action}</div>}
      </header>
      <div className={scroll ? "min-h-0 flex-1 overflow-y-auto p-5 [scrollbar-width:thin]" : "flex-1 p-5"}>{children}</div>
    </section>
  );
}

export function Muted({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-gbd-grey">{children}</p>;
}
