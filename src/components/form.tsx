// Small shared form pieces in GBD style.
import { trError } from "@/lib/errors";

export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center bg-gbd-mist/40 px-6 py-16">
      <div className="w-full max-w-sm space-y-4 rounded-xl border border-gbd-line bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold uppercase tracking-wide text-gbd-navy">{title}</h1>
        {children}
      </div>
    </main>
  );
}

export const inputClass =
  "mt-1 w-full rounded-md border border-gbd-line bg-white px-3 py-2 focus:border-gbd-blue focus:outline-none";

export const primaryButton =
  "rounded-md bg-gbd-navy px-4 py-2 font-semibold uppercase tracking-wide text-white hover:bg-gbd-navy-dark disabled:opacity-50";

export const secondaryButton =
  "rounded-md border border-gbd-navy px-4 py-2 font-semibold uppercase tracking-wide text-gbd-navy hover:bg-gbd-mist disabled:opacity-50";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-gbd-grey">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-gbd-grey">{hint}</span>}
    </label>
  );
}

export function Message({ kind, children }: { kind: "error" | "ok"; children: React.ReactNode }) {
  return (
    <p className={`rounded-md p-3 text-sm ${kind === "error" ? "bg-red-50 text-red-700" : "bg-gbd-mist text-gbd-navy"}`}>
      {kind === "error" && typeof children === "string" ? trError(children) : children}
    </p>
  );
}
