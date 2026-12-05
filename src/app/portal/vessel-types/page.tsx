"use client";

import { useState } from "react";
import { Gate } from "@/lib/access";
import { CANAL_LIMITS, SEGMENTS } from "@/lib/reference/vessel-sizes";
import { Card } from "@/components/dashboard/card";

export default function VesselTypesPage() {
  return <Gate need="account">{() => <VesselTypes />}</Gate>;
}

const COLORS = ["#cfe3f1", "#a9cbe3", "#7fb0d2", "#4c86ab", "#3a6c93", "#2e517d", "#262e67", "#1b2150", "#e8b808", "#c99a00", "#8a6b00", "#5a4500"];

function VesselTypes() {
  const [segId, setSegId] = useState(SEGMENTS[0].id);
  const seg = SEGMENTS.find((s) => s.id === segId)!;
  const max = Math.max(...seg.classes.map((c) => c.max));
  // Log scale so small and large ships both show.
  const lmin = Math.log10(Math.min(...seg.classes.map((c) => c.min)));
  const lmax = Math.log10(max);
  const pos = (v: number) => ((Math.log10(v) - lmin) / (lmax - lmin)) * 100;
  const ticks = [1000, 3000, 10000, 30000, 100000, 300000].filter((t) => t >= 10 ** lmin && t <= max);

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 sm:px-6 py-8">
      <div>
        <h1 className="text-3xl font-light uppercase text-gbd-navy">
          Gemi <span className="font-extrabold">boyut sınıfları</span>
        </h1>
        <p className="text-gbd-grey">Segmentlere göre ticari boyut adları. Aralıklar kaynaktan kaynağa biraz değişir.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {SEGMENTS.map((s) => (
          <button
            key={s.id}
            onClick={() => setSegId(s.id)}
            className={`rounded-md px-4 py-2 text-sm font-bold uppercase tracking-wide ${s.id === segId ? "bg-gbd-navy text-white" : "border border-gbd-navy text-gbd-navy hover:bg-gbd-mist"}`}
          >
            {s.title}
          </button>
        ))}
      </div>

      <Card title={`${seg.title} ölçeği`} action={`${seg.unit}, logaritmik ölçek`}>
        <div className="space-y-2">
          {seg.classes.map((c, i) => (
            <div key={c.name} className="grid grid-cols-[11rem_1fr] items-center gap-3 text-sm">
              <span className="truncate font-semibold text-gbd-navy" title={c.name}>
                {c.name}
              </span>
              <div className="relative h-7 rounded bg-gbd-mist/60">
                <div
                  className="absolute top-0 flex h-7 items-center overflow-hidden rounded px-2 text-[11px] font-bold whitespace-nowrap"
                  style={{
                    left: `${pos(c.min)}%`,
                    width: `${Math.max(pos(c.max) - pos(c.min), 2)}%`,
                    background: COLORS[i % COLORS.length],
                    color: i >= 3 && i <= 7 ? "white" : "#1b2150",
                  }}
                  title={`${c.min.toLocaleString("tr-TR")} - ${c.max.toLocaleString("tr-TR")} ${seg.unit}`}
                >
                  {(c.min / 1000).toLocaleString("tr-TR")}k-{(c.max / 1000).toLocaleString("tr-TR")}k
                </div>
              </div>
            </div>
          ))}
          <div className="grid grid-cols-[11rem_1fr] gap-3 text-[11px] text-gbd-grey">
            <span />
            <div className="relative h-4">
              {ticks.map((t) => (
                <span key={t} className="absolute -translate-x-1/2" style={{ left: `${pos(t)}%` }}>
                  {t >= 1000 ? `${t / 1000}k` : t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {seg.classes.map((c, i) => (
          <article key={c.name} className="rounded-xl border border-gbd-line p-5">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
              <h2 className="font-extrabold uppercase tracking-wide text-gbd-navy">{c.name}</h2>
            </div>
            <p className="mt-1 text-sm font-semibold">
              {c.min.toLocaleString("tr-TR")} - {c.max.toLocaleString("tr-TR")} {seg.unit}
            </p>
            <p className="text-sm text-gbd-grey">Typical: {c.typical}</p>
            <p className="mt-2 text-sm">{c.notes}</p>
            {c.index && <p className="mt-2 text-xs font-bold uppercase text-gbd-blue">Index: {c.index}</p>}
          </article>
        ))}
      </div>
      {seg.footnote && <p className="text-sm text-gbd-grey">{seg.footnote}</p>}

      <Card title="Kanal ve boğaz sınırları">
        <ul className="divide-y divide-gbd-line/70 text-sm">
          {CANAL_LIMITS.map((c) => (
            <li key={c.name} className="grid gap-1 py-2 sm:grid-cols-[18rem_1fr]">
              <span className="font-semibold text-gbd-navy">{c.name}</span>
              <span>{c.limits}</span>
            </li>
          ))}
        </ul>
      </Card>
    </main>
  );
}
