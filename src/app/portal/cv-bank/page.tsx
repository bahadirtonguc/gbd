"use client";

import { trError } from "@/lib/errors";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { Avatar } from "@/components/avatar";
import { inputClass, primaryButton, secondaryButton } from "@/components/form";
import { CV_BUCKET, PHOTO_BUCKET, openPrivateFile, useSignedUrls } from "@/lib/storage";
import type { ActivityArea } from "@/lib/types";

type CvEntry = {
  member_id: string;
  first_name: string;
  last_name: string;
  photo_path: string | null;
  headline: string | null;
  city: string | null;
  email: string | null;
  company_name: string | null;
  title: string | null;
  areas: string[];
  open_to_work: boolean;
  cv_path: string;
  cv_updated_at: string | null;
};

function fetchCvs(q: string, area: string, openOnly: boolean) {
  return createClient().rpc("cv_bank", { p_query: q || null, p_area: area || null, p_open_only: openOnly });
}

export default function CvBankPage() {
  return <Gate need="member">{() => <CvBank />}</Gate>;
}

function CvBank() {
  const [areas, setAreas] = useState<ActivityArea[]>([]);
  const [query, setQuery] = useState("");
  const [area, setArea] = useState("");
  const [openOnly, setOpenOnly] = useState(false);
  const [rows, setRows] = useState<CvEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const photos = useSignedUrls(PHOTO_BUCKET, (rows ?? []).map((r) => r.photo_path));

  useEffect(() => {
    createClient()
      .from("activity_areas")
      .select("id, slug, name")
      .order("sort_order")
      .then(({ data }) => setAreas((data as ActivityArea[]) ?? []));
    fetchCvs("", "", false).then(({ data, error }) => {
      if (error) setError(error.message);
      else setRows(data as CvEntry[]);
    });
  }, []);

  async function search(e?: React.FormEvent) {
    e?.preventDefault();
    const { data, error } = await fetchCvs(query, area, openOnly);
    if (error) return setError(error.message);
    setError(null);
    setRows(data as CvEntry[]);
  }

  async function open(path: string) {
    try {
      await openPrivateFile(CV_BUCKET, path);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-light uppercase text-gbd-navy">
            CV <span className="font-extrabold">bankası</span>
          </h1>
          <p className="text-gbd-grey">GBD üyelerinin paylaştığı CV’ler, yalnızca üyelere açık.</p>
        </div>
        <Link href="/portal/profile#cv" className={secondaryButton}>
          CV’mi paylaş
        </Link>
      </div>

      <form onSubmit={search} className="grid gap-4 rounded-xl border border-gbd-line bg-gbd-mist/40 p-5 md:grid-cols-4">
        <label className="block md:col-span-2">
          <span className="text-sm font-medium text-gbd-grey">Anahtar kelime</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} className={inputClass} placeholder="ör. tanker chartering" />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-gbd-grey">Faaliyet alanı</span>
          <select value={area} onChange={(e) => setArea(e.target.value)} className={inputClass}>
            <option value="">Tüm alanlar</option>
            {areas.map((a) => (
              <option key={a.id} value={a.slug}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 self-end pb-2 text-sm">
          <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} />
          Yalnızca fırsatlara açık olanlar
        </label>
        <div className="md:col-span-4">
          <button type="submit" className={primaryButton}>
            Ara
          </button>
        </div>
      </form>

      {error && <p className="text-red-600">{trError(error)}</p>}
      {rows && rows.length === 0 && <p className="text-gbd-grey">CV bulunamadı.</p>}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows?.map((r) => (
          <article key={r.member_id} className="flex flex-col gap-3 rounded-xl border border-gbd-line p-5">
            <div className="flex gap-3">
              <Avatar url={r.photo_path ? photos[r.photo_path] : null} first={r.first_name} last={r.last_name} size={48} />
              <div className="min-w-0">
                <h2 className="font-bold text-gbd-navy">
                  {r.first_name} {r.last_name}
                </h2>
                {r.headline && <p className="text-sm">{r.headline}</p>}
                <p className="text-xs text-gbd-grey">
                  {[r.title, r.company_name, r.city].filter(Boolean).join(" · ")}
                </p>
              </div>
            </div>
            {r.open_to_work && (
              <span className="w-fit rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">Fırsatlara açık</span>
            )}
            {r.areas.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {r.areas.map((a) => (
                  <span key={a} className="rounded-full bg-gbd-mist px-2 py-0.5 text-xs font-semibold text-gbd-navy">
                    {a}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-auto flex items-center justify-between pt-2">
              <button onClick={() => open(r.cv_path)} className={primaryButton}>
                CV’yi görüntüle
              </button>
              {r.email && (
                <a href={`mailto:${r.email}`} className="text-sm text-gbd-blue hover:underline">
                  İletişim
                </a>
              )}
            </div>
            {r.cv_updated_at && (
              <p className="text-xs text-gbd-grey">Updated {new Date(r.cv_updated_at).toLocaleDateString("tr-TR")}</p>
            )}
          </article>
        ))}
      </div>
    </main>
  );
}
