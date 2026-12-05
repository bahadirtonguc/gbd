"use client";

import { trError } from "@/lib/errors";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { Card, Muted } from "@/components/dashboard/card";

type Overview = {
  counts: Record<string, number>;
  recent_accounts: { email: string; created_at: string; last_sign_in_at: string | null; confirmed: boolean; member_name: string | null; is_admin: boolean }[];
  unlinked_accounts: { email: string; created_at: string }[];
  top_cities: { city: string; n: number }[];
  imports: { run_at: string; file_name: string | null; summary: Record<string, number> }[];
};

export default function AdminPage() {
  return <Gate need="admin">{() => <AdminHome />}</Gate>;
}

const STATS: [string, string][] = [
  ["members", "Üyeler"],
  ["active_members", "Aktif üyelik"],
  ["with_account", "Hesabı olan"],
  ["kvkk", "KVKK onayı"],
  ["listed", "Rehberde"],
  ["cvs", "Paylaşılan CV"],
  ["companies", "Şirketler"],
  ["unlinked_accounts", "Eşleşmeyen hesaplar"],
];

function dt(iso: string | null) {
  return iso ? new Date(iso).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "-";
}

function AdminHome() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    createClient()
      .rpc("admin_overview")
      .then(({ data, error }) => (error ? setError(error.message) : setData(data as Overview)));
  }, []);

  const c = data?.counts ?? {};
  const pct = (n: number | undefined) => (c.members ? `${Math.round(((n ?? 0) / c.members) * 100)}%` : "");

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-light uppercase text-gbd-navy">
          GBD <span className="font-extrabold">yönetim</span>
        </h1>
        <div className="flex flex-wrap gap-2">
          {[
            ["/admin/members", "Üye ekle"],
            ["/admin/import", "Üye aktar"],
            ["/admin/announcements", "Duyuru yayınla"],
            ["/admin/events", "Etkinlik ekle"],
            ["/admin/market", "Endeks gir"],
            ["/admin/bunkers", "Bunker fiyatı gir"],
            ["/admin/dues", "Aidatlar"],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="rounded-md bg-gbd-navy px-3 py-2 text-xs font-bold uppercase tracking-wide text-white hover:bg-gbd-navy-dark">
              {label}
            </Link>
          ))}
        </div>
      </div>

      {error && <p className="text-red-600">{trError(error)}</p>}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {STATS.map(([key, label]) => (
          <div key={key} className={`rounded-xl border p-5 ${key === "unlinked_accounts" && c[key] ? "border-amber-300 bg-amber-50" : "border-gbd-line bg-gbd-mist/40"}`}>
            <div className="text-sm text-gbd-grey">{label}</div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-gbd-navy">{data ? (c[key] ?? 0) : "-"}</span>
              {["with_account", "kvkk", "listed"].includes(key) && <span className="text-sm text-gbd-grey">{pct(c[key])}</span>}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Son hesaplar" className="lg:col-span-2">
          {!data ? (
            <Muted>Yükleniyor...</Muted>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-gbd-grey">
                  <tr>
                    <th className="pb-2 pr-3">E-posta</th>
                    <th className="pb-2 pr-3">Üye</th>
                    <th className="pb-2 pr-3">Oluşturma</th>
                    <th className="pb-2">Son giriş</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_accounts.map((a) => (
                    <tr key={a.email} className="border-t border-gbd-line/70">
                      <td className="py-1.5 pr-3">
                        {a.email}
                        {a.is_admin && <span className="ml-2 rounded bg-gbd-gold px-1.5 text-[10px] font-bold uppercase text-gbd-navy">Yönetici</span>}
                        {!a.confirmed && <span className="ml-2 text-xs text-amber-700">doğrulanmadı</span>}
                      </td>
                      <td className="py-1.5 pr-3">{a.member_name ?? (a.is_admin ? "" : <span className="text-amber-700">eşleşme yok</span>)}</td>
                      <td className="py-1.5 pr-3 text-gbd-grey">{dt(a.created_at)}</td>
                      <td className="py-1.5 text-gbd-grey">{dt(a.last_sign_in_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title="Eşleşmeyen hesaplar">
          <p className="mb-3 text-xs text-gbd-grey">
            E-postası hiçbir üye kaydında olmayan hesaplar. Üye listesine adresleri eklenene kadar hiçbir şey göremezler.
          </p>
          {!data ? (
            <Muted>Yükleniyor...</Muted>
          ) : data.unlinked_accounts.length === 0 ? (
            <Muted>Yok.</Muted>
          ) : (
            <ul className="space-y-1 text-sm">
              {data.unlinked_accounts.map((a) => (
                <li key={a.email} className="flex justify-between gap-2">
                  <span className="truncate">{a.email}</span>
                  <span className="shrink-0 text-gbd-grey">{dt(a.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Şehirlere göre üyeler">
          {!data ? (
            <Muted>Yükleniyor...</Muted>
          ) : data.top_cities.length === 0 ? (
            <Muted>Henüz üye yok.</Muted>
          ) : (
            <ul className="space-y-2 text-sm">
              {data.top_cities.map((t) => (
                <li key={t.city}>
                  <div className="flex justify-between">
                    <span>{t.city}</span>
                    <span className="font-semibold">{t.n}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded bg-gbd-mist">
                    <div className="h-1.5 rounded bg-gbd-blue" style={{ width: `${(t.n / data.top_cities[0].n) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Aktarım geçmişi" className="lg:col-span-2" action={<Link href="/admin/import" className="text-gbd-blue hover:underline">Yeni aktarım</Link>}>
          {!data ? (
            <Muted>Yükleniyor...</Muted>
          ) : data.imports.length === 0 ? (
            <Muted>Henüz aktarım yok. Üye listesi Excel dosyasıyla başlayın.</Muted>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-gbd-grey">
                <tr>
                  <th className="pb-2 pr-3">Tarih</th>
                  <th className="pb-2 pr-3">Dosya</th>
                  <th className="pb-2 pr-3 text-right">Satır</th>
                  <th className="pb-2 pr-3 text-right">Eklenen</th>
                  <th className="pb-2 pr-3 text-right">Güncellenen</th>
                  <th className="pb-2 text-right">Hata</th>
                </tr>
              </thead>
              <tbody>
                {data.imports.map((r) => (
                  <tr key={r.run_at} className="border-t border-gbd-line/70">
                    <td className="py-1.5 pr-3">{dt(r.run_at)}</td>
                    <td className="py-1.5 pr-3">{r.file_name}</td>
                    <td className="py-1.5 pr-3 text-right">{r.summary.total}</td>
                    <td className="py-1.5 pr-3 text-right">{r.summary.created}</td>
                    <td className="py-1.5 pr-3 text-right">{r.summary.updated}</td>
                    <td className={`py-1.5 text-right ${r.summary.errors ? "text-red-600" : ""}`}>{r.summary.errors}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </main>
  );
}
