"use client";

import { useState } from "react";
import { Gate } from "@/lib/access";
import { inputClass } from "@/components/form";
import { ABBREVIATIONS, type AbbrCategory } from "@/lib/reference/abbreviations";

const CAT_TR: Record<AbbrCategory, string> = {
  Laytime: "Laytime",
  "Charter terms": "Çarter terimleri",
  "Cargo & ports": "Yük ve limanlar",
  Vessel: "Gemi",
  Fuel: "Yakıt",
  "Trade areas": "Ticaret bölgeleri",
  "Documents & bodies": "Belgeler ve kuruluşlar",
};

const CATEGORIES: AbbrCategory[] = ["Laytime", "Charter terms", "Cargo & ports", "Vessel", "Fuel", "Trade areas", "Documents & bodies"];

function fold(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export default function GlossaryPage() {
  return <Gate need="account">{() => <Glossary />}</Gate>;
}

function Glossary() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<AbbrCategory | "">("");
  const needle = fold(q);
  const words = q.toLowerCase().trim();
  const list = ABBREVIATIONS.filter(
    (a) =>
      (!cat || a.category === cat) &&
      (!needle || fold(a.abbr).includes(needle) || a.meaning.toLowerCase().includes(words) || (a.note ?? "").toLowerCase().includes(words)),
  ).sort((a, b) => a.abbr.localeCompare(b.abbr));

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 sm:px-6 py-8">
      <div>
        <h1 className="text-3xl font-light uppercase text-gbd-navy">
          Denizcilik <span className="font-extrabold">kısaltmaları</span>
        </h1>
        <p className="text-gbd-grey">{ABBREVIATIONS.length} kiralama, laytime ve ticaret terimi.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ara, ör. SHINC veya demurrage" className={`${inputClass} mt-0 max-w-sm`} autoFocus />
        <div className="flex flex-wrap gap-1.5">
          {(["", ...CATEGORIES] as const).map((c) => (
            <button
              key={c || "all"}
              onClick={() => setCat(c)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${cat === c ? "bg-gbd-navy text-white" : "bg-gbd-mist text-gbd-navy hover:bg-gbd-line"}`}
            >
              {c ? CAT_TR[c] : "Tümü"}
            </button>
          ))}
        </div>
      </div>
      <dl className="divide-y divide-gbd-line rounded-xl border border-gbd-line">
        {list.map((a) => (
          <div key={a.abbr} className="grid gap-1 px-5 py-3 sm:grid-cols-[12rem_1fr]">
            <dt className="font-extrabold tracking-wide text-gbd-navy">{a.abbr}</dt>
            <dd>
              <span className="font-semibold">{a.meaning}</span>
              <span className="ml-2 rounded-full bg-gbd-mist px-2 py-0.5 text-[10px] font-bold uppercase text-gbd-blue">{CAT_TR[a.category]}</span>
              {a.note && <p className="text-sm text-gbd-grey">{a.note}</p>}
            </dd>
          </div>
        ))}
        {list.length === 0 && <p className="px-5 py-4 text-gbd-grey">Sonuç yok.</p>}
      </dl>
    </main>
  );
}
