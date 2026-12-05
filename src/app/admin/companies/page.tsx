"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { Message, inputClass, primaryButton, secondaryButton } from "@/components/form";
import { Card, Muted } from "@/components/dashboard/card";

type Pending = {
  id: string;
  title: string | null;
  wants_primary: boolean;
  start_date: string | null;
  requested_at: string | null;
  member: { id: string; first_name: string; last_name: string; email: string | null } | null;
  company: { id: string; name: string; city: string | null; website: string | null; status: string } | null;
};

type Row = {
  id: string;
  name: string;
  city: string | null;
  status: string;
  affiliations: { count: number }[];
  company_managers: { member_id: string; member: { first_name: string; last_name: string } | null }[];
};

type MemberHit = { id: string; first_name: string; last_name: string; email: string | null };

export default function AdminCompaniesPage() {
  return <Gate need="admin">{() => <AdminCompanies />}</Gate>;
}

function AdminCompanies() {
  const [pending, setPending] = useState<Pending[] | null>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [filter, setFilter] = useState("");
  const [newName, setNewName] = useState("");
  const [newCity, setNewCity] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [p, c] = await Promise.all([
      supabase
        .from("affiliations")
        .select(
          "id, title, wants_primary, start_date, requested_at, member:members(id, first_name, last_name, email), company:companies(id, name, city, website, status)",
        )
        .eq("status", "pending")
        .order("requested_at"),
      supabase
        .from("companies")
        .select("id, name, city, status, affiliations(count), company_managers(member_id, member:members(first_name, last_name))")
        .order("name"),
    ]);
    if (p.error || c.error) setMsg({ kind: "error", text: (p.error ?? c.error)!.message });
    setPending((p.data as unknown as Pending[]) ?? []);
    setRows((c.data as unknown as Row[]) ?? []);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the database
    load();
  }, [load]);

  const run = async (p: PromiseLike<{ error: { message: string } | null }>, ok: string) => {
    setMsg(null);
    const { error } = await p;
    if (error) return setMsg({ kind: "error", text: error.message });
    setMsg({ kind: "ok", text: ok });
    load();
  };

  const supabase = createClient();
  const shown = (rows ?? []).filter((r) => !filter || r.name.toLowerCase().includes(filter.toLowerCase()));

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
      <h1 className="text-2xl font-extrabold uppercase tracking-wide text-gbd-navy">Şirketler</h1>
      {msg && <Message kind={msg.kind}>{msg.text}</Message>}

      <Card title={`Onay bekleyenler${pending?.length ? ` (${pending.length})` : ""}`}>
        {!pending ? (
          <Muted>Yükleniyor...</Muted>
        ) : pending.length === 0 ? (
          <Muted>Bekleyen talep yok.</Muted>
        ) : (
          <ul className="divide-y divide-gbd-line/70">
            {pending.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p>
                    <span className="font-semibold text-gbd-navy">
                      {r.member?.first_name} {r.member?.last_name}
                    </span>{" "}
                    <span className="text-gbd-grey">{r.member?.email}</span>
                  </p>
                  <p>
                    {r.title ? `${r.title}, ` : "Çalıştığı şirket: "}
                    <span className="font-semibold">{r.company?.name}</span>
                    {r.company?.city && <span className="text-gbd-grey"> &middot; {r.company.city}</span>}
                    {r.company?.status === "pending" && (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                        Yeni şirket{r.company.website ? ` · ${r.company.website}` : ""}
                      </span>
                    )}
                    {r.wants_primary && <span className="ml-2 text-xs text-gbd-grey">(ana şirket)</span>}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className={primaryButton}
                    onClick={() => run(supabase.rpc("admin_review_affiliation", { p_id: r.id, p_approve: true }), "Onaylandı.")}
                  >
                    Onayla
                  </button>
                  <button
                    type="button"
                    className={secondaryButton}
                    onClick={() => {
                      const note = prompt("Gerekçe (üyeye gösterilir, isteğe bağlı)");
                      if (note === null) return;
                      run(supabase.rpc("admin_review_affiliation", { p_id: r.id, p_approve: false, p_note: note || null }), "Reddedildi.");
                    }}
                  >
                    Reddet
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-gbd-grey">
          Yeni bir şirkete bağlantıyı onaylamak şirketi de onaylar. Önce mükerrer kayıt olup olmadığına bakın; aşağıdan şirketleri birleştirebilirsiniz.
        </p>
      </Card>

      <Card title="Şirket ekle">
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!newName.trim()) return;
            run(supabase.from("companies").insert({ name: newName.trim(), city: newCity.trim() || null }), `${newName.trim()} eklendi.`).then(() => {
              setNewName("");
              setNewCity("");
            });
          }}
        >
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Şirket adı" className={`${inputClass} mt-0 max-w-xs`} />
          <input value={newCity} onChange={(e) => setNewCity(e.target.value)} placeholder="Şehir" className={`${inputClass} mt-0 max-w-[12rem]`} />
          <button className={primaryButton}>Ekle</button>
        </form>
      </Card>

      <Card title={`Tüm şirketler${rows ? ` (${rows.length})` : ""}`}>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="İsme göre süz" className={`${inputClass} mb-3 max-w-xs`} />
        {!rows ? (
          <Muted>Yükleniyor...</Muted>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-gbd-grey">
                <tr>
                  <th className="pb-2">Şirket</th>
                  <th className="pb-2">Şehir</th>
                  <th className="pb-2 text-right">Bağlantı</th>
                  <th className="pb-2 pl-4">Sayfa yöneticileri</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <CompanyRowView
                    key={r.id}
                    r={r}
                    all={rows}
                    open={open === r.id}
                    toggle={() => setOpen(open === r.id ? null : r.id)}
                    run={run}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </main>
  );
}

function CompanyRowView({
  r,
  all,
  open,
  toggle,
  run,
}: {
  r: Row;
  all: Row[];
  open: boolean;
  toggle: () => void;
  run: (p: PromiseLike<{ error: { message: string } | null }>, ok: string) => Promise<void>;
}) {
  const supabase = createClient();
  const [into, setInto] = useState("");
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<MemberHit[]>([]);

  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = setTimeout(async () => {
      const s = q.trim().replace(/[%,()]/g, "");
      const { data } = await createClient()
        .from("members")
        .select("id, first_name, last_name, email")
        .or(`first_name.ilike.%${s}%,last_name.ilike.%${s}%,email.ilike.%${s}%`)
        .limit(6);
      setHits((data as MemberHit[]) ?? []);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <>
      <tr className="border-t border-gbd-line/70">
        <td className="py-2">
          <Link href={`/portal/companies/${r.id}`} className="font-semibold text-gbd-navy hover:underline">
            {r.name}
          </Link>
          {r.status === "pending" && (
            <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">onay bekliyor</span>
          )}
        </td>
        <td className="py-2 text-gbd-grey">{r.city}</td>
        <td className="py-2 text-right tabular-nums">{r.affiliations[0]?.count ?? 0}</td>
        <td className="py-2 pl-4 text-gbd-grey">
          {r.company_managers.map((m) => `${m.member?.first_name} ${m.member?.last_name}`).join(", ") || "-"}
        </td>
        <td className="py-2 text-right">
          <button type="button" onClick={toggle} className="text-xs font-semibold text-gbd-blue hover:underline">
            {open ? "Kapat" : "Yönet"}
          </button>
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={5} className="bg-gbd-mist/40 p-4">
            <div className="grid gap-6 md:grid-cols-3">
              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-wide text-gbd-grey">Sayfa yöneticileri</p>
                <ul className="space-y-1">
                  {r.company_managers.map((m) => (
                    <li key={m.member_id} className="flex items-center justify-between gap-2">
                      <span>
                        {m.member?.first_name} {m.member?.last_name}
                      </span>
                      <button
                        type="button"
                        className="text-xs text-red-700 hover:underline"
                        onClick={() =>
                          run(
                            supabase.from("company_managers").delete().eq("company_id", r.id).eq("member_id", m.member_id),
                            "Yönetici kaldırıldı.",
                          )
                        }
                      >
                        kaldır
                      </button>
                    </li>
                  ))}
                </ul>
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Yönetici olarak üye ekle" className={inputClass} />
                {q.trim().length >= 2 && (
                  <ul className="mt-1 rounded-md border border-gbd-line bg-white">
                    {hits.map((h) => (
                      <li key={h.id}>
                        <button
                          type="button"
                          className="block w-full px-2 py-1 text-left hover:bg-gbd-mist"
                          onClick={() => {
                            setQ("");
                            run(supabase.from("company_managers").insert({ company_id: r.id, member_id: h.id }), `${h.first_name} ${h.last_name} artık ${r.name} sayfasını düzenleyebilir.`);
                          }}
                        >
                          {h.first_name} {h.last_name} <span className="text-xs text-gbd-grey">{h.email}</span>
                        </button>
                      </li>
                    ))}
                    {hits.length === 0 && <li className="px-2 py-1 text-gbd-grey">Sonuç yok</li>}
                  </ul>
                )}
              </div>
              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-wide text-gbd-grey">Mükerrer kaydı birleştir</p>
                <select value={into} onChange={(e) => setInto(e.target.value)} className={inputClass}>
                  <option value="">Her şeyi şuraya taşı...</option>
                  {all
                    .filter((x) => x.id !== r.id)
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                        {x.city ? ` (${x.city})` : ""}
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  disabled={!into}
                  className={`${secondaryButton} mt-2`}
                  onClick={() => {
                    const target = all.find((x) => x.id === into);
                    if (target && confirm(`${r.name} kaydındaki tüm kişiler ${target.name} kaydına taşınsın ve ${r.name} silinsin mi?`))
                      run(supabase.rpc("admin_merge_companies", { p_from: r.id, p_into: into }), `${r.name}, ${target.name} ile birleştirildi.`);
                  }}
                >
                  Birleştir
                </button>
              </div>
              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-wide text-gbd-grey">Diğer</p>
                <p className="text-xs text-gbd-grey">Bilgileri, logoyu ve faaliyet alanlarını şirket sayfasında düzenleyin.</p>
                <Link href={`/portal/companies/${r.id}`} className={`${secondaryButton} mt-2 inline-block`}>
                  Şirket sayfasını aç
                </Link>
                <button
                  type="button"
                  className="mt-3 block text-xs text-red-700 hover:underline"
                  onClick={() =>
                    confirm(`${r.name} silinsin mi? Üye bağlantıları da kaldırılır.`) &&
                    run(supabase.from("companies").delete().eq("id", r.id), `${r.name} silindi.`)
                  }
                >
                  Şirketi sil
                </button>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
