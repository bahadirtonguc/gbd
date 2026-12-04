"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { Field, Message, inputClass, primaryButton, secondaryButton } from "@/components/form";
import { Card, Muted } from "@/components/dashboard/card";
import { CV_BUCKET, PHOTO_BUCKET } from "@/lib/storage";

type Row = {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  city: string | null;
  mobile: string | null;
  phone: string | null;
  user_id: string | null;
  is_listed: boolean;
  photo_path: string | null;
  cv_path: string | null;
  external_ref: string | null;
  memberships: { status: string; membership_number: string | null }[];
  affiliations: { is_primary: boolean; title: string | null; company: { name: string } | null }[];
};

const STATUSES = ["active", "pending", "suspended", "ended"] as const;
const EMPTY = { first_name: "", last_name: "", email: "", mobile: "", phone: "", city: "", company: "", title: "", membership_number: "", status: "active" };

function fold(s: string) {
  return s
    .replace(/[İIı]/g, "i")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "");
}

function load() {
  return createClient()
    .from("members")
    .select(
      "id, first_name, last_name, email, city, mobile, phone, user_id, is_listed, photo_path, cv_path, external_ref, memberships(status, membership_number), affiliations(is_primary, title, company:companies(name))",
    )
    .order("last_name")
    .order("first_name")
    .limit(5000);
}

export default function AdminMembersPage() {
  return <Gate need="admin">{() => <Members />}</Gate>;
}

function Members() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(
    () =>
      load().then(({ data, error }) => {
        if (error) setMsg({ kind: "error", text: error.message });
        else setRows(data as unknown as Row[]);
      }),
    [],
  );
  useEffect(() => {
    load().then(({ data, error }) => {
      if (error) setMsg({ kind: "error", text: error.message });
      else setRows(data as unknown as Row[]);
    });
  }, []);

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const { error } = await createClient().rpc("admin_add_member", { p: form });
    setBusy(false);
    if (error) return setMsg({ kind: "error", text: error.message });
    setMsg({ kind: "ok", text: `${form.first_name} ${form.last_name} added.` });
    setForm(EMPTY);
    refresh();
  }

  async function setStatus(r: Row, status: string) {
    const { error } = await createClient().rpc("admin_set_membership_status", { p_member_id: r.id, p_status: status });
    if (error) return setMsg({ kind: "error", text: error.message });
    refresh();
  }

  async function remove(r: Row) {
    const name = `${r.first_name} ${r.last_name}`;
    const warn = r.user_id ? "\n\nThis member has a portal account. The account stays but loses access." : "";
    if (!confirm(`Delete ${name} and all their data (company links, membership, photo, CV)? This cannot be undone.${warn}`)) return;
    const supabase = createClient();
    const { error } = await supabase.from("members").delete().eq("id", r.id);
    if (error) return setMsg({ kind: "error", text: error.message });
    if (r.photo_path) await supabase.storage.from(PHOTO_BUCKET).remove([r.photo_path]);
    if (r.cv_path) await supabase.storage.from(CV_BUCKET).remove([r.cv_path]);
    setMsg({ kind: "ok", text: `${name} deleted.` });
    refresh();
  }

  const needle = fold(q.trim());
  const list = (rows ?? []).filter((r) => {
    const status = r.memberships[0]?.status ?? "none";
    if (statusFilter && status !== statusFilter) return false;
    if (!needle) return true;
    const company = r.affiliations.find((a) => a.is_primary)?.company?.name ?? "";
    return fold(`${r.first_name} ${r.last_name} ${r.email ?? ""} ${r.city ?? ""} ${company} ${r.external_ref ?? ""}`).includes(needle);
  });

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-light uppercase text-gbd-navy">
          Manage <span className="font-extrabold">members</span>
        </h1>
        <button onClick={() => setShowForm((s) => !s)} className={primaryButton}>
          {showForm ? "Close" : "Add member"}
        </button>
      </div>

      {msg && <Message kind={msg.kind}>{msg.text}</Message>}

      {showForm && (
        <Card title="New member">
          <form onSubmit={add} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="First name *">
                <input required value={form.first_name} onChange={set("first_name")} className={inputClass} />
              </Field>
              <Field label="Last name *">
                <input required value={form.last_name} onChange={set("last_name")} className={inputClass} />
              </Field>
              <Field label="Member no" hint="Must be unique. Imports match on it.">
                <input value={form.membership_number} onChange={set("membership_number")} className={inputClass} />
              </Field>
              <Field label="E-mail" hint="The member signs up with this address.">
                <input type="email" value={form.email} onChange={set("email")} className={inputClass} />
              </Field>
              <Field label="Mobile">
                <input value={form.mobile} onChange={set("mobile")} className={inputClass} />
              </Field>
              <Field label="Office phone">
                <input value={form.phone} onChange={set("phone")} className={inputClass} />
              </Field>
              <Field label="Company" hint="Matched to an existing company by name, or created.">
                <input value={form.company} onChange={set("company")} className={inputClass} />
              </Field>
              <Field label="Title">
                <input value={form.title} onChange={set("title")} className={inputClass} />
              </Field>
              <Field label="City">
                <input value={form.city} onChange={set("city")} className={inputClass} />
              </Field>
              <Field label="Membership status">
                <select value={form.status} onChange={set("status")} className={inputClass}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={busy} className={primaryButton}>
                {busy ? "Saving..." : "Add member"}
              </button>
              <button type="button" onClick={() => setForm(EMPTY)} className={secondaryButton}>
                Clear
              </button>
            </div>
          </form>
        </Card>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, e-mail, company, city, member no" className="w-full max-w-md rounded-md border border-gbd-line bg-white px-3 py-2 focus:border-gbd-blue focus:outline-none" />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44 rounded-md border border-gbd-line bg-white px-3 py-2">
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {rows && (
          <span className="text-sm text-gbd-grey">
            {list.length} of {rows.length}
          </span>
        )}
      </div>

      <Card title="Members">
        {!rows ? (
          <Muted>Loading...</Muted>
        ) : list.length === 0 ? (
          <Muted>No members found.</Muted>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-gbd-grey">
                <tr>
                  <th className="pb-2 pr-3">No</th>
                  <th className="pb-2 pr-3">Name</th>
                  <th className="pb-2 pr-3">Company</th>
                  <th className="pb-2 pr-3">City</th>
                  <th className="pb-2 pr-3">E-mail</th>
                  <th className="pb-2 pr-3">Account</th>
                  <th className="pb-2 pr-3">Status</th>
                  <th className="pb-2" />
                </tr>
              </thead>
              <tbody>
                {list.slice(0, 500).map((r) => {
                  const aff = r.affiliations.find((a) => a.is_primary);
                  const ms = r.memberships[0];
                  return (
                    <tr key={r.id} className="border-t border-gbd-line/70 align-top">
                      <td className="py-2 pr-3 tabular-nums text-gbd-grey">{ms?.membership_number ?? r.external_ref ?? ""}</td>
                      <td className="py-2 pr-3 font-semibold text-gbd-navy">
                        {r.first_name} {r.last_name}
                        {r.is_listed && <span className="ml-1 text-[10px] font-bold uppercase text-emerald-600">listed</span>}
                      </td>
                      <td className="py-2 pr-3">
                        {aff?.company?.name}
                        {aff?.title && <span className="block text-xs text-gbd-grey">{aff.title}</span>}
                      </td>
                      <td className="py-2 pr-3">{r.city}</td>
                      <td className="py-2 pr-3">{r.email}</td>
                      <td className="py-2 pr-3">{r.user_id ? <span className="text-emerald-700">yes</span> : <span className="text-gbd-grey">no</span>}</td>
                      <td className="py-2 pr-3">
                        <select
                          value={ms?.status ?? ""}
                          onChange={(e) => setStatus(r, e.target.value)}
                          className={`rounded border border-gbd-line px-1 py-0.5 text-xs ${ms?.status === "active" ? "text-emerald-700" : "text-amber-700"}`}
                        >
                          {!ms && <option value="">none</option>}
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 text-right">
                        <button onClick={() => remove(r)} className="text-xs font-semibold text-red-600 hover:underline">
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {list.length > 500 && <p className="pt-2 text-xs text-gbd-grey">Showing the first 500. Narrow the search to see others.</p>}
          </div>
        )}
      </Card>
    </main>
  );
}
