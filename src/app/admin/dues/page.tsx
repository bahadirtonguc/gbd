"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { Message, inputClass, primaryButton } from "@/components/form";
import { Card, Muted } from "@/components/dashboard/card";
import { fmtDate } from "@/components/dashboard/format";
import { DUE_COLUMNS, DueBadge, KIND_LABEL, StatusBadge, dueState, fmtMoney, openAmount, todayIstanbul, type Due } from "@/components/dues";

type SummaryRow = {
  member_id: string;
  first_name: string;
  last_name: string;
  membership_number: string | null;
  status: string;
  currency: string | null;
  charged: number;
  paid: number;
  balance: number;
  open_items: number;
  oldest_open_year: number | null;
};

type Msg = { kind: "ok" | "error"; text: string } | null;

export default function AdminDuesPage() {
  return <Gate need="admin">{() => <DuesAdmin />}</Gate>;
}

function fold(s: string) {
  return s.replace(/[İIı]/g, "i").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
}

function DuesAdmin() {
  const [rows, setRows] = useState<SummaryRow[] | null>(null);
  const [filter, setFilter] = useState<"debt" | "all">("debt");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [msg, setMsg] = useState<Msg>(null);

  const refresh = useCallback(() => createClient().rpc("admin_dues_summary").then(({ data }) => setRows((data as SummaryRow[]) ?? [])), []);
  useEffect(() => {
    createClient()
      .rpc("admin_dues_summary")
      .then(({ data }) => setRows((data as SummaryRow[]) ?? []));
  }, []);

  // One line per member: several currencies are listed together.
  const members = new Map<string, { m: SummaryRow; lines: SummaryRow[] }>();
  for (const r of rows ?? []) {
    const cur = members.get(r.member_id);
    if (cur) cur.lines.push(r);
    else members.set(r.member_id, { m: r, lines: [r] });
  }
  const needle = fold(q.trim());
  const list = [...members.values()].filter(
    ({ m, lines }) =>
      (filter === "all" || lines.some((l) => Number(l.balance) > 0)) &&
      (!needle || fold(`${m.first_name} ${m.last_name} ${m.membership_number ?? ""}`).includes(needle)),
  );

  const totals = new Map<string, number>();
  for (const r of rows ?? []) if (r.currency && Number(r.balance) > 0) totals.set(r.currency, (totals.get(r.currency) ?? 0) + Number(r.balance));
  const inArrears = [...members.values()].filter(({ lines }) => lines.some((l) => Number(l.balance) > 0)).length;

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-6 py-8">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Outstanding">
          {!rows ? (
            <Muted>Loading...</Muted>
          ) : (
            <div className="text-sm">
              {totals.size === 0 ? (
                <p className="text-2xl font-bold text-emerald-700">Nothing outstanding</p>
              ) : (
                [...totals.entries()].map(([cur, v]) => (
                  <p key={cur} className="text-2xl font-bold text-red-700">
                    {fmtMoney(v, cur)}
                  </p>
                ))
              )}
              <p className="mt-1 text-gbd-grey">
                {inArrears} of {members.size} members have an open balance.
              </p>
            </div>
          )}
        </Card>
        <GenerateCard onDone={refresh} setMsg={setMsg} />
      </div>

      {msg && <Message kind={msg.kind}>{msg.text}</Message>}

      <Card
        title="Members"
        action={
          <span className="flex items-center gap-2">
            <select value={filter} onChange={(e) => setFilter(e.target.value as "debt" | "all")} className="rounded-md border border-gbd-line px-2 py-1 text-xs">
              <option value="debt">With open balance</option>
              <option value="all">All members</option>
            </select>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="w-40 rounded-md border border-gbd-line px-2 py-1 text-xs" />
          </span>
        }
      >
        {!rows ? (
          <Muted>Loading...</Muted>
        ) : list.length === 0 ? (
          <Muted>{filter === "debt" ? "No member has an open balance." : "No members."}</Muted>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wide text-gbd-grey">
                <tr>
                  <th className="pb-2 pr-3 text-left">Member</th>
                  <th className="pb-2 pr-3 text-left">No.</th>
                  <th className="pb-2 pr-3 text-left">Status</th>
                  <th className="pb-2 pr-3 text-right">Charged</th>
                  <th className="pb-2 pr-3 text-right">Paid</th>
                  <th className="pb-2 pr-3 text-right">Balance</th>
                  <th className="pb-2 text-right">Open since</th>
                </tr>
              </thead>
              <tbody>
                {list.map(({ m, lines }) => {
                  const open = openId === m.member_id;
                  const money = (k: "charged" | "paid" | "balance") =>
                    lines.filter((l) => l.currency).map((l) => <span key={l.currency} className="block">{fmtMoney(Number(l[k]), l.currency!)}</span>);
                  const oldest = Math.min(...lines.map((l) => l.oldest_open_year ?? Infinity));
                  return (
                    <FragmentRows key={m.member_id}>
                      <tr className={`cursor-pointer border-t border-gbd-line/70 hover:bg-gbd-mist/40 ${open ? "bg-gbd-mist/40" : ""}`} onClick={() => setOpenId(open ? null : m.member_id)}>
                        <td className="py-2 pr-3 font-semibold text-gbd-navy">
                          {open ? "− " : "+ "}
                          {m.first_name} {m.last_name}
                        </td>
                        <td className="py-2 pr-3">{m.membership_number ?? "-"}</td>
                        <td className="py-2 pr-3">
                          <StatusBadge status={m.status} />
                        </td>
                        <td className="py-2 pr-3 text-right tabular-nums">{money("charged")}</td>
                        <td className="py-2 pr-3 text-right tabular-nums">{money("paid")}</td>
                        <td className="py-2 pr-3 text-right font-semibold tabular-nums">{money("balance")}</td>
                        <td className="py-2 text-right">{Number.isFinite(oldest) ? oldest : "-"}</td>
                      </tr>
                      {open && (
                        <tr>
                          <td colSpan={7} className="bg-gbd-mist/30 p-4">
                            <MemberDues memberId={m.member_id} onChange={refresh} setMsg={setMsg} />
                          </td>
                        </tr>
                      )}
                    </FragmentRows>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </main>
  );
}

function FragmentRows({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

function GenerateCard({ onDone, setMsg }: { onDone: () => void; setMsg: (m: Msg) => void }) {
  const [year, setYear] = useState(() => todayIstanbul().slice(0, 4));
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("TRY");
  const [dueDate, setDueDate] = useState("");
  const [onlyActive, setOnlyActive] = useState(true);
  const [busy, setBusy] = useState(false);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(amount.replace(/[\s,]/g, ""));
    if (!Number.isFinite(amt) || amt < 0) return setMsg({ kind: "error", text: "Enter a valid amount." });
    if (!confirm(`Charge ${fmtMoney(amt, currency)} annual dues for ${year} to ${onlyActive ? "every active member" : "every member"} who has no ${year} dues yet?`)) return;
    setBusy(true);
    const { data, error } = await createClient().rpc("admin_generate_dues", {
      p_year: Number(year),
      p_amount: amt,
      p_currency: currency,
      p_due_date: dueDate || null,
      p_only_active: onlyActive,
    });
    setBusy(false);
    if (error) return setMsg({ kind: "error", text: error.message });
    setMsg({ kind: "ok", text: `Added ${year} annual dues for ${data} member(s). Members who already had a ${year} line were skipped.` });
    onDone();
  }

  return (
    <Card title="Charge annual dues" className="lg:col-span-2">
      <form onSubmit={run} className="flex flex-wrap items-end gap-3 text-sm">
        <label className="block w-24">
          <span className="text-xs font-medium text-gbd-grey">Year</span>
          <input type="number" min="1990" max="2100" required value={year} onChange={(e) => setYear(e.target.value)} className={inputClass} />
        </label>
        <label className="block w-36">
          <span className="text-xs font-medium text-gbd-grey">Amount</span>
          <input inputMode="decimal" required value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />
        </label>
        <label className="block w-24">
          <span className="text-xs font-medium text-gbd-grey">Currency</span>
          <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={inputClass}>
            <option>TRY</option>
            <option>USD</option>
            <option>EUR</option>
          </select>
        </label>
        <label className="block w-44">
          <span className="text-xs font-medium text-gbd-grey">Due date</span>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
        </label>
        <label className="flex items-center gap-2 pb-2">
          <input type="checkbox" checked={onlyActive} onChange={(e) => setOnlyActive(e.target.checked)} />
          Active members only
        </label>
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Working..." : "Charge"}
        </button>
      </form>
      <p className="mt-3 text-xs text-gbd-grey">
        Adds one annual line per member. Running it again for the same year does not double-charge. Single charges and
        payments are entered per member below.
      </p>
    </Card>
  );
}

function MemberDues({ memberId, onChange, setMsg }: { memberId: string; onChange: () => void; setMsg: (m: Msg) => void }) {
  const [dues, setDues] = useState<Due[] | null>(null);
  const [payFor, setPayFor] = useState<string | null>(null);
  const [pay, setPay] = useState({ amount: "", date: todayIstanbul(), ref: "" });
  const [add, setAdd] = useState({ kind: "annual" as Due["kind"], year: todayIstanbul().slice(0, 4), amount: "", currency: "TRY", due: "", description: "" });

  const load = useCallback(
    () =>
      createClient()
        .from("dues")
        .select(DUE_COLUMNS)
        .eq("member_id", memberId)
        .order("year", { ascending: false })
        .then(({ data }) => setDues((data as Due[]) ?? [])),
    [memberId],
  );
  useEffect(() => {
    createClient()
      .from("dues")
      .select(DUE_COLUMNS)
      .eq("member_id", memberId)
      .order("year", { ascending: false })
      .then(({ data }) => setDues((data as Due[]) ?? []));
  }, [memberId]);

  const done = (text: string) => {
    setMsg({ kind: "ok", text });
    load();
    onChange();
  };

  async function recordPayment(d: Due, full: boolean) {
    const amt = full ? openAmount(d) : Number(pay.amount.replace(/[\s,]/g, ""));
    if (!Number.isFinite(amt) || amt <= 0) return setMsg({ kind: "error", text: "Enter the amount paid." });
    const paid = Number(d.paid_amount) + amt;
    const { error } = await createClient()
      .from("dues")
      .update({
        paid_amount: paid,
        paid_at: full ? todayIstanbul() : pay.date || null,
        payment_ref: (full ? d.payment_ref : pay.ref.trim() || d.payment_ref) ?? null,
      })
      .eq("id", d.id);
    if (error) return setMsg({ kind: "error", text: error.message });
    setPayFor(null);
    setPay({ amount: "", date: todayIstanbul(), ref: "" });
    done(`Payment of ${fmtMoney(amt, d.currency)} recorded.`);
  }

  async function undoPayments(d: Due) {
    if (!confirm("Set the paid amount of this line back to zero?")) return;
    const { error } = await createClient().from("dues").update({ paid_amount: 0, paid_at: null, payment_ref: null }).eq("id", d.id);
    if (error) return setMsg({ kind: "error", text: error.message });
    done("Payments cleared.");
  }

  async function remove(d: Due) {
    if (!confirm(`Delete ${KIND_LABEL[d.kind]} ${d.year}?`)) return;
    const { error } = await createClient().from("dues").delete().eq("id", d.id);
    if (error) return setMsg({ kind: "error", text: error.message });
    done("Line deleted.");
  }

  async function addLine(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(add.amount.replace(/[\s,]/g, ""));
    if (!Number.isFinite(amt) || amt < 0) return setMsg({ kind: "error", text: "Enter a valid amount." });
    const { error } = await createClient().from("dues").insert({
      member_id: memberId,
      kind: add.kind,
      year: Number(add.year),
      amount: amt,
      currency: add.currency,
      due_date: add.due || null,
      description: add.description.trim() || null,
    });
    if (error) return setMsg({ kind: "error", text: error.message.includes("dues_one_annual") ? `This member already has annual dues for ${add.year}.` : error.message });
    setAdd((a) => ({ ...a, amount: "", description: "" }));
    done("Charge added.");
  }

  const today = todayIstanbul();
  const small = "rounded-md border border-gbd-line px-2 py-1 text-sm";

  return (
    <div className="space-y-4">
      {!dues ? (
        <Muted>Loading...</Muted>
      ) : dues.length === 0 ? (
        <Muted>No dues for this member yet.</Muted>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-xs uppercase tracking-wide text-gbd-grey">
            <tr>
              <th className="pb-1 pr-3 text-left">Year</th>
              <th className="pb-1 pr-3 text-left">Item</th>
              <th className="pb-1 pr-3 text-left">Due</th>
              <th className="pb-1 pr-3 text-right">Amount</th>
              <th className="pb-1 pr-3 text-right">Paid</th>
              <th className="pb-1 pr-3 text-left">Status</th>
              <th className="pb-1 text-right" />
            </tr>
          </thead>
          <tbody>
            {dues.map((d) => (
              <FragmentRows key={d.id}>
                <tr className="border-t border-gbd-line/70">
                  <td className="py-1.5 pr-3 font-semibold">{d.year}</td>
                  <td className="py-1.5 pr-3">
                    {KIND_LABEL[d.kind]}
                    {d.description && <span className="block text-xs text-gbd-grey">{d.description}</span>}
                  </td>
                  <td className="py-1.5 pr-3">{d.due_date ? fmtDate(d.due_date) : "-"}</td>
                  <td className="py-1.5 pr-3 text-right tabular-nums">{fmtMoney(Number(d.amount), d.currency)}</td>
                  <td className="py-1.5 pr-3 text-right tabular-nums">
                    {fmtMoney(Number(d.paid_amount), d.currency)}
                    {(d.paid_at || d.payment_ref) && (
                      <span className="block text-xs text-gbd-grey">
                        {d.paid_at && fmtDate(d.paid_at)} {d.payment_ref}
                      </span>
                    )}
                  </td>
                  <td className="py-1.5 pr-3">
                    <DueBadge state={dueState(d, today)} />
                  </td>
                  <td className="whitespace-nowrap py-1.5 text-right text-xs font-semibold">
                    {openAmount(d) > 0 && (
                      <>
                        <button onClick={() => recordPayment(d, true)} className="mr-3 text-emerald-700 hover:underline">
                          Mark paid
                        </button>
                        <button onClick={() => setPayFor(payFor === d.id ? null : d.id)} className="mr-3 text-gbd-blue hover:underline">
                          Part payment
                        </button>
                      </>
                    )}
                    {Number(d.paid_amount) > 0 && (
                      <button onClick={() => undoPayments(d)} className="mr-3 text-gbd-grey hover:underline">
                        Undo paid
                      </button>
                    )}
                    <button onClick={() => remove(d)} className="text-red-600 hover:underline">
                      Delete
                    </button>
                  </td>
                </tr>
                {payFor === d.id && (
                  <tr>
                    <td colSpan={7} className="pb-2">
                      <div className="flex flex-wrap items-center gap-2 rounded-md bg-white p-2">
                        <input inputMode="decimal" placeholder={`Amount (open ${fmtMoney(openAmount(d), d.currency)})`} value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} className={`${small} w-56`} />
                        <input type="date" value={pay.date} onChange={(e) => setPay({ ...pay, date: e.target.value })} className={small} />
                        <input placeholder="Reference (receipt, bank ref.)" value={pay.ref} onChange={(e) => setPay({ ...pay, ref: e.target.value })} className={`${small} w-56`} />
                        <button onClick={() => recordPayment(d, false)} className="rounded-md bg-gbd-navy px-3 py-1 text-sm font-semibold text-white">
                          Record
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </FragmentRows>
            ))}
          </tbody>
        </table>
      )}

      <form onSubmit={addLine} className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-xs font-bold uppercase text-gbd-grey">Add charge</span>
        <select value={add.kind} onChange={(e) => setAdd({ ...add, kind: e.target.value as Due["kind"] })} className={small}>
          <option value="annual">Annual dues</option>
          <option value="entrance">Entrance fee</option>
          <option value="other">Other</option>
        </select>
        <input type="number" min="1990" max="2100" value={add.year} onChange={(e) => setAdd({ ...add, year: e.target.value })} className={`${small} w-20`} />
        <input inputMode="decimal" required placeholder="Amount" value={add.amount} onChange={(e) => setAdd({ ...add, amount: e.target.value })} className={`${small} w-28`} />
        <select value={add.currency} onChange={(e) => setAdd({ ...add, currency: e.target.value })} className={small}>
          <option>TRY</option>
          <option>USD</option>
          <option>EUR</option>
        </select>
        <input type="date" title="Due date" value={add.due} onChange={(e) => setAdd({ ...add, due: e.target.value })} className={small} />
        <input placeholder="Note (optional)" value={add.description} onChange={(e) => setAdd({ ...add, description: e.target.value })} className={`${small} w-48`} />
        <button type="submit" className="rounded-md bg-gbd-navy px-3 py-1 font-semibold text-white">
          Add
        </button>
      </form>
    </div>
  );
}
