"use client";

import { PhoneInput, normalizePhone, phoneIsValid } from "@/components/phone-input";
import { CityInput } from "@/components/city-field";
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
const STATUS_TR: Record<string, string> = { active: "aktif", pending: "beklemede", suspended: "askıda", ended: "sona erdi" };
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
  const [formKey, setFormKey] = useState(0);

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
    if (!phoneIsValid(form.mobile) || !phoneIsValid(form.phone)) {
      return setMsg({ kind: "error", text: "Telefon numarası eksik veya hatalı." });
    }
    setBusy(true);
    setMsg(null);
    const { error } = await createClient().rpc("admin_add_member", {
      p: { ...form, mobile: normalizePhone(form.mobile) ?? "", phone: normalizePhone(form.phone) ?? "" },
    });
    setBusy(false);
    if (error) return setMsg({ kind: "error", text: error.message });
    setMsg({ kind: "ok", text: `${form.first_name} ${form.last_name} eklendi.` });
    setForm(EMPTY);
    setFormKey((k) => k + 1);
    refresh();
  }

  async function setStatus(r: Row, status: string) {
    const { error } = await createClient().rpc("admin_set_membership_status", { p_member_id: r.id, p_status: status });
    if (error) return setMsg({ kind: "error", text: error.message });
    refresh();
  }

  async function remove(r: Row) {
    const name = `${r.first_name} ${r.last_name}`;
    const warn = r.user_id ? "\n\nBu üyenin portal hesabı var. Hesap kalır ama erişimini kaybeder." : "";
    if (!confirm(`${name} ve tüm verileri (şirket bağlantıları, üyelik, fotoğraf, CV) silinsin mi? Bu işlem geri alınamaz.${warn}`)) return;
    const supabase = createClient();
    const { error } = await supabase.from("members").delete().eq("id", r.id);
    if (error) return setMsg({ kind: "error", text: error.message });
    if (r.photo_path) await supabase.storage.from(PHOTO_BUCKET).remove([r.photo_path]);
    if (r.cv_path) await supabase.storage.from(CV_BUCKET).remove([r.cv_path]);
    setMsg({ kind: "ok", text: `${name} silindi.` });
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
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-light uppercase text-gbd-navy">
          Üye <span className="font-extrabold">yönetimi</span>
        </h1>
        <button onClick={() => setShowForm((s) => !s)} className={primaryButton}>
          {showForm ? "Kapat" : "Üye ekle"}
        </button>
      </div>

      {msg && <Message kind={msg.kind}>{msg.text}</Message>}

      {showForm && (
        <Card title="Yeni üye">
          <form onSubmit={add} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Ad *">
                <input required value={form.first_name} onChange={set("first_name")} className={inputClass} />
              </Field>
              <Field label="Soyad *">
                <input required value={form.last_name} onChange={set("last_name")} className={inputClass} />
              </Field>
              <Field label="Üye no" hint="Tekil olmalı. Aktarımlar bu numarayla eşleşir.">
                <input value={form.membership_number} onChange={set("membership_number")} className={inputClass} />
              </Field>
              <Field label="E-posta" hint="Üye bu adresle hesap oluşturur.">
                <input type="email" value={form.email} onChange={set("email")} className={inputClass} />
              </Field>
              <Field label="Cep telefonu">
                <PhoneInput key={`m${formKey}`} value={form.mobile} onChange={(v) => setForm((f) => ({ ...f, mobile: v }))} />
              </Field>
              <Field label="Ofis telefonu">
                <PhoneInput key={`p${formKey}`} value={form.phone} onChange={(v) => setForm((f) => ({ ...f, phone: v }))} />
              </Field>
              <Field label="Şirket" hint="İsimle mevcut şirkete bağlanır, yoksa yeni şirket oluşturulur.">
                <input value={form.company} onChange={set("company")} className={inputClass} />
              </Field>
              <Field label="Unvan">
                <input value={form.title} onChange={set("title")} className={inputClass} />
              </Field>
              <Field label="Şehir">
                <CityInput value={form.city} onChange={(v) => setForm((f) => ({ ...f, city: v }))} />
              </Field>
              <Field label="Üyelik durumu">
                <select value={form.status} onChange={set("status")} className={inputClass}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_TR[s]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={busy} className={primaryButton}>
                {busy ? "Kaydediliyor..." : "Üye ekle"}
              </button>
              <button type="button" onClick={() => setForm(EMPTY)} className={secondaryButton}>
                Temizle
              </button>
            </div>
          </form>
        </Card>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="İsim, e-posta, şirket, şehir, üye no ara" className="w-full max-w-md rounded-md border border-gbd-line bg-white px-3 py-2 focus:border-gbd-blue focus:outline-none" />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44 rounded-md border border-gbd-line bg-white px-3 py-2">
          <option value="">Tüm durumlar</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_TR[s]}
            </option>
          ))}
        </select>
        {rows && (
          <span className="text-sm text-gbd-grey">
            {list.length} of {rows.length}
          </span>
        )}
      </div>

      <Card title="Üyeler">
        {!rows ? (
          <Muted>Yükleniyor...</Muted>
        ) : list.length === 0 ? (
          <Muted>Üye bulunamadı.</Muted>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-gbd-grey">
                <tr>
                  <th className="pb-2 pr-3">No</th>
                  <th className="pb-2 pr-3">Ad soyad</th>
                  <th className="pb-2 pr-3">Şirket</th>
                  <th className="pb-2 pr-3">Şehir</th>
                  <th className="pb-2 pr-3">E-posta</th>
                  <th className="pb-2 pr-3">Hesap</th>
                  <th className="pb-2 pr-3">Durum</th>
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
                        {r.is_listed && <span className="ml-1 text-[10px] font-bold uppercase text-emerald-600">rehberde</span>}
                      </td>
                      <td className="py-2 pr-3">
                        {aff?.company?.name}
                        {aff?.title && <span className="block text-xs text-gbd-grey">{aff.title}</span>}
                      </td>
                      <td className="py-2 pr-3">{r.city}</td>
                      <td className="py-2 pr-3">{r.email}</td>
                      <td className="py-2 pr-3">{r.user_id ? <span className="text-emerald-700">var</span> : <span className="text-gbd-grey">yok</span>}</td>
                      <td className="py-2 pr-3">
                        <select
                          value={ms?.status ?? ""}
                          onChange={(e) => setStatus(r, e.target.value)}
                          className={`rounded border border-gbd-line px-1 py-0.5 text-xs ${ms?.status === "active" ? "text-emerald-700" : "text-amber-700"}`}
                        >
                          {!ms && <option value="">yok</option>}
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {STATUS_TR[s]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 text-right">
                        <button onClick={() => remove(r)} className="text-xs font-semibold text-red-600 hover:underline">
                          Sil
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {list.length > 500 && <p className="pt-2 text-xs text-gbd-grey">İlk 500 kayıt gösteriliyor. Diğerleri için aramayı daraltın.</p>}
          </div>
        )}
      </Card>
    </main>
  );
}
