"use client";

import { useState } from "react";
import { Gate } from "@/lib/access";
import { Card } from "@/components/dashboard/card";
import { INCOTERMS, INCOTERM_TIPS, type Party } from "@/lib/reference/incoterms";

export default function IncotermsPage() {
  return <Gate need="account">{() => <Incoterms />}</Gate>;
}

const COLUMNS: { key: "exportClearance" | "mainCarriage" | "insurance" | "unloading" | "importClearance" | "vessel"; label: string }[] = [
  { key: "exportClearance", label: "İhracat gümrüğü" },
  { key: "mainCarriage", label: "Ana taşıma" },
  { key: "vessel", label: "Gemiyi kiralayan" },
  { key: "insurance", label: "Sigorta" },
  { key: "unloading", label: "Varışta boşaltma" },
  { key: "importClearance", label: "İthalat gümrüğü ve vergiler" },
];

const MODE_TR = { "Sea and inland waterway": "Deniz ve iç su yolu", "Any mode": "Tüm taşıma türleri" } as const;

function Cell({ who }: { who: Party }) {
  if (who === "-") return <span className="text-gbd-grey">gerekmez</span>;
  return (
    <span className={`rounded px-2 py-0.5 text-xs font-bold ${who === "Seller" ? "bg-gbd-navy text-white" : "bg-gbd-gold text-gbd-navy"}`}>
      {who === "Seller" ? "Satıcı" : "Alıcı"}
    </span>
  );
}

function Incoterms() {
  const [selected, setSelected] = useState("FOB");
  const term = INCOTERMS.find((t) => t.code === selected)!;

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 sm:px-6 py-8">
      <div>
        <h1 className="text-3xl font-light uppercase text-gbd-navy">
          Incoterms<sup className="text-base">®</sup> <span className="font-extrabold">2020</span>
        </h1>
        <p className="text-gbd-grey">11 ICC teslim şekline göre kim neyi üstlenir. Bu bir özettir; esas olan ICC kurallarının metnidir.</p>
      </div>

      {(["Sea and inland waterway", "Any mode"] as const).map((mode) => (
        <div key={mode} className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-gbd-blue">{MODE_TR[mode]}</p>
          <div className="flex flex-wrap gap-2">
            {INCOTERMS.filter((t) => t.mode === mode).map((t) => (
              <button
                key={t.code}
                onClick={() => setSelected(t.code)}
                className={`rounded-lg border px-4 py-2 text-left ${t.code === selected ? "border-gbd-navy bg-gbd-navy text-white" : "border-gbd-line hover:border-gbd-blue"}`}
              >
                <span className="block text-lg font-extrabold leading-tight">{t.code}</span>
                <span className={`block text-xs ${t.code === selected ? "text-white/80" : "text-gbd-grey"}`}>{t.name}</span>
              </button>
            ))}
          </div>
        </div>
      ))}

      <Card title={`${term.code} · ${term.name}`} action={`${term.group} grubu · ${MODE_TR[term.mode]}`}>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="rounded-lg border-l-4 border-gbd-gold bg-gbd-mist/60 p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-gbd-blue">Riskin alıcıya geçtiği an</p>
              <p className="mt-1 font-semibold">{term.risk}</p>
            </div>
            <p>{term.notes}</p>
          </div>
          <ul className="divide-y divide-gbd-line/70 text-sm">
            {COLUMNS.map((c) => (
              <li key={c.key} className="flex items-center justify-between py-2">
                <span>{c.label}</span>
                <Cell who={term[c.key]} />
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <Card title="Tüm terimler bir bakışta">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-gbd-grey">
              <tr>
                <th className="pb-2 pr-3">Terim</th>
                {COLUMNS.map((c) => (
                  <th key={c.key} className="pb-2 pr-3">
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {INCOTERMS.map((t) => (
                <tr key={t.code} onClick={() => setSelected(t.code)} className={`cursor-pointer border-t border-gbd-line/70 hover:bg-gbd-mist/50 ${t.code === selected ? "bg-gbd-mist" : ""}`}>
                  <td className="py-2 pr-3">
                    <span className="font-extrabold text-gbd-navy">{t.code}</span>
                    <span className="block text-xs text-gbd-grey">{t.name}</span>
                  </td>
                  {COLUMNS.map((c) => (
                    <td key={c.key} className="py-2 pr-3">
                      <Cell who={t[c.key]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Brokerler için notlar">
        <ul className="list-disc space-y-2 pl-5 text-sm">
          {INCOTERM_TIPS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </Card>
    </main>
  );
}
