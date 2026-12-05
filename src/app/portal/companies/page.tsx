"use client";

import { trError } from "@/lib/errors";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { inputClass } from "@/components/form";
import { ProvinceSelect } from "@/components/city-field";
import type { ActivityArea } from "@/lib/types";
import { useSignedUrls } from "@/lib/storage";
import { COMPANY_TYPES, typeLabel, CompanyLogo, LOGO_BUCKET, type CompanyRow } from "@/lib/companies";

export default function CompaniesPage() {
  return <Gate need="member">{() => <Companies />}</Gate>;
}

function Companies() {
  const [areas, setAreas] = useState<ActivityArea[]>([]);
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [type, setType] = useState("");
  const [area, setArea] = useState("");
  const [rows, setRows] = useState<CompanyRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const logos = useSignedUrls(LOGO_BUCKET, (rows ?? []).map((r) => r.logo_path));

  useEffect(() => {
    createClient()
      .from("activity_areas")
      .select("id, slug, name")
      .order("sort_order")
      .then(({ data }) => setAreas((data as ActivityArea[]) ?? []));
  }, []);

  useEffect(() => {
    const t = setTimeout(async () => {
      const { data, error } = await createClient().rpc("search_companies", {
        p_query: q || null,
        p_city: city || null,
        p_type: type || null,
        p_area: area || null,
      });
      if (error) setError(error.message);
      else {
        setError(null);
        setRows(data as CompanyRow[]);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [q, city, type, area]);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold uppercase tracking-wide text-gbd-navy">Şirketler</h1>
          <p className="text-sm text-gbd-grey">
            GBD üyelerinin çalıştığı şirketler. Şirketiniz listede yok mu?{" "}
            <Link href="/portal/profile" className="font-semibold text-gbd-blue underline">
              Profilim
            </Link>{" "}
            sayfasından ekleyin.
          </p>
        </div>
        {rows && <p className="text-sm text-gbd-grey">{rows.length} şirket</p>}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="İsimle ara" className={inputClass} />
        <ProvinceSelect value={city} onChange={setCity} />
        <select value={type} onChange={(e) => setType(e.target.value)} className={inputClass}>
          <option value="">Tüm şirket türleri</option>
          {COMPANY_TYPES.map((t) => (
            <option key={t} value={t}>
              {typeLabel(t)}
            </option>
          ))}
        </select>
        <select value={area} onChange={(e) => setArea(e.target.value)} className={inputClass}>
          <option value="">Tüm faaliyet alanları</option>
          {areas.map((a) => (
            <option key={a.id} value={a.slug}>
              {a.name}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{trError(error)}</p>}
      {!rows && !error && <p className="mt-6 text-gbd-grey">Yükleniyor...</p>}
      {rows && rows.length === 0 && <p className="mt-6 text-gbd-grey">Eşleşen şirket yok.</p>}

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows?.map((c) => (
          <li key={c.id}>
            <Link
              href={`/portal/companies/${c.id}`}
              className="flex h-full gap-3 rounded-xl border border-gbd-line bg-white p-4 hover:border-gbd-blue hover:shadow-sm"
            >
              <CompanyLogo url={c.logo_path ? logos[c.logo_path] : null} name={c.name} />
              <div className="min-w-0">
                <p className="font-bold text-gbd-navy">{c.name}</p>
                <p className="text-sm text-gbd-grey">
                  {[c.city, c.members ? `${c.members} üye` : null].filter(Boolean).join(" · ")}
                </p>
                {(c.types.length > 0 || c.areas.length > 0) && (
                  <p className="mt-1 line-clamp-2 text-xs text-gbd-grey">{[...c.types.map(typeLabel), ...c.areas].join(", ")}</p>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
