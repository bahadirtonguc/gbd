"use client";

// Shared bits for membership dues (admin and member views).

export type Due = {
  id: string;
  member_id: string;
  kind: "annual" | "entrance" | "other";
  year: number;
  description: string | null;
  amount: number;
  currency: string;
  due_date: string | null;
  paid_amount: number;
  paid_at: string | null;
  payment_ref: string | null;
};

export const DUE_COLUMNS = "id, member_id, kind, year, description, amount, currency, due_date, paid_amount, paid_at, payment_ref";

export const KIND_LABEL: Record<Due["kind"], string> = { annual: "Yıllık aidat", entrance: "Giriş ücreti", other: "Diğer" };

export function fmtMoney(n: number, currency = "TRY") {
  try {
    return new Intl.NumberFormat("tr-TR", { style: "currency", currency, maximumFractionDigits: 2 }).format(n);
  } catch {
    return `${n.toFixed(2)} ${currency}`;
  }
}

export function openAmount(d: Due) {
  return Math.max(Number(d.amount) - Number(d.paid_amount), 0);
}

export type DueState = "paid" | "partly" | "overdue" | "open";

export function dueState(d: Due, today: string): DueState {
  const open = openAmount(d);
  if (open === 0) return "paid";
  if (d.due_date && d.due_date < today) return "overdue";
  return Number(d.paid_amount) > 0 ? "partly" : "open";
}

const STATE_STYLE: Record<DueState, [string, string]> = {
  paid: ["Ödendi", "bg-emerald-100 text-emerald-800"],
  partly: ["Kısmen ödendi", "bg-amber-100 text-amber-800"],
  overdue: ["Gecikmiş", "bg-red-100 text-red-700"],
  open: ["Ödenmedi", "bg-gbd-mist text-gbd-navy"],
};

export function DueBadge({ state }: { state: DueState }) {
  const [label, cls] = STATE_STYLE[state];
  return <span className={`rounded px-2 py-0.5 text-[11px] font-bold uppercase ${cls}`}>{label}</span>;
}

export const MEMBERSHIP_STATUS_STYLE: Record<string, [string, string]> = {
  active: ["Aktif", "bg-emerald-100 text-emerald-800"],
  pending: ["Beklemede", "bg-amber-100 text-amber-800"],
  suspended: ["Askıda", "bg-red-100 text-red-700"],
  ended: ["Sona erdi", "bg-gray-200 text-gray-700"],
  none: ["Üyelik yok", "bg-gray-100 text-gray-600"],
};

export function StatusBadge({ status }: { status: string }) {
  const [label, cls] = MEMBERSHIP_STATUS_STYLE[status] ?? [status, "bg-gray-100 text-gray-600"];
  return <span className={`rounded px-2 py-0.5 text-[11px] font-bold uppercase ${cls}`}>{label}</span>;
}

// Outstanding totals per currency.
export function balances(dues: Due[]): [string, number][] {
  const m = new Map<string, number>();
  for (const d of dues) m.set(d.currency, (m.get(d.currency) ?? 0) + openAmount(d));
  return [...m.entries()].filter(([, v]) => v > 0);
}

export function todayIstanbul() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" });
}
