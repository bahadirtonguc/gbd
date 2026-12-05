"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { DEFAULT_SELECTION, INDEX_BY_CODE, INDEX_GROUPS, INDICES, type IndexGroup } from "@/lib/reference/indices";
import { Card, Muted } from "./card";
import { fmtDate, fmtNumber } from "./format";

type Row = { code: string; as_of: string; value: number };
const STORE_KEY = "gbd.indices";

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <span className="inline-block w-20" />;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 80},${22 - ((v - min) / span) * 20}`).join(" ");
  return (
    <svg viewBox="0 0 80 24" className="h-6 w-20" aria-hidden>
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function useSelection() {
  // Read once on the client. The list only renders after data loads, so the
  // server markup (loading text) does not depend on it.
  const [sel, setSel] = useState<string[]>(() => {
    if (typeof window === "undefined") return DEFAULT_SELECTION;
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) ?? "null");
      return Array.isArray(saved) ? saved.filter((c) => INDEX_BY_CODE.has(c)) : DEFAULT_SELECTION;
    } catch {
      return DEFAULT_SELECTION;
    }
  });
  const toggle = (code: string) =>
    setSel((s) => {
      const next = s.includes(code) ? s.filter((c) => c !== code) : [...s, code];
      localStorage.setItem(STORE_KEY, JSON.stringify(next));
      return next;
    });
  return [sel, toggle] as const;
}

// With `fill`, the card takes the height of its row and the list scrolls.
export function IndicesCard({ fill = false }: { fill?: boolean }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [sel, toggle] = useSelection();
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    Promise.all([
      createClient().from("market_indices").select("code, as_of, value").order("as_of", { ascending: false }).limit(600),
      fetch("/api/feeds/indices")
        .then((r) => (r.ok ? r.json() : { points: [] }))
        .catch(() => ({ points: [] })),
    ]).then(([db, feed]) => {
      // Values entered by GBD come first; feed values fill the other dates.
      const seen = new Set<string>();
      const all: Row[] = [];
      for (const r of [...((db.data as Row[]) ?? []), ...((feed.points as Row[]) ?? [])]) {
        const key = `${r.code}|${r.as_of}`;
        if (seen.has(key)) continue;
        seen.add(key);
        all.push({ ...r, value: Number(r.value) });
      }
      setRows(all.sort((a, b) => (a.as_of < b.as_of ? 1 : -1)));
    });
  }, []);

  const byCode = new Map<string, Row[]>();
  for (const r of rows ?? []) byCode.set(r.code, [...(byCode.get(r.code) ?? []), r]);
  const shown = INDICES.filter((i) => sel.includes(i.code));

  const picker = (
    <button onClick={() => setPicking((p) => !p)} className="font-semibold text-gbd-blue hover:underline">
      {picking ? "Bitti" : "Endeks seç"}
    </button>
  );

  return (
    <Card title="Navlun endeksleri" action={picker} scroll={fill} className={fill ? "h-full max-h-[32rem] lg:max-h-none" : ""}>
      {picking ? (
        <div className="space-y-4 text-sm">
          {(Object.keys(INDEX_GROUPS) as IndexGroup[]).map((g) => (
            <fieldset key={g}>
              <legend className="mb-1 text-xs font-bold uppercase tracking-wide text-gbd-grey">{INDEX_GROUPS[g]}</legend>
              <div className="grid gap-1 sm:grid-cols-2">
                {INDICES.filter((i) => i.group === g).map((i) => (
                  <label key={i.code} className="flex items-center gap-2">
                    <input type="checkbox" checked={sel.includes(i.code)} onChange={() => toggle(i.code)} />
                    <span>
                      <span className="font-semibold">{i.code}</span> <span className="text-gbd-grey">{i.name}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <p className="text-xs text-gbd-grey">Seçiminiz bu tarayıcıda saklanır.</p>
        </div>
      ) : !rows ? (
        <Muted>Yükleniyor...</Muted>
      ) : shown.length === 0 ? (
        <Muted>Gösterilecek endeks seçin.</Muted>
      ) : (
        <ul className="divide-y divide-gbd-line/70 text-sm">
          {shown.map((def) => {
            const series = byCode.get(def.code) ?? [];
            const [cur, prev] = series;
            const change = cur && prev ? cur.value - prev.value : null;
            const pct = change !== null && prev.value ? (change / prev.value) * 100 : null;
            const color = change === null || change === 0 ? "text-gbd-grey" : change > 0 ? "text-emerald-600" : "text-red-600";
            const digits = cur && cur.value < 100 ? 2 : 0;
            return (
              <li key={def.code} className="flex items-center gap-3 py-2" title={`${def.name} · ${def.source} · ${def.freq}`}>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-gbd-navy">{def.code}</div>
                  <div className="truncate text-xs text-gbd-grey">{def.name}</div>
                </div>
                <span className={color}>
                  <Sparkline values={series.slice(0, 20).reverse().map((r) => r.value)} />
                </span>
                <div className="w-32 text-right">
                  {cur ? (
                    <>
                      <div className="font-semibold tabular-nums">
                        {fmtNumber(cur.value, digits)} <span className="text-xs font-normal text-gbd-grey">{def.unit}</span>
                      </div>
                      <div className="text-xs tabular-nums text-gbd-grey">
                        <span className={color}>
                          {change === null ? "" : `${change > 0 ? "+" : ""}${fmtNumber(pct, 1)}% `}
                        </span>
                        {fmtDate(cur.as_of, { day: "numeric", month: "short" })}
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-gbd-grey">{def.auto ? "Veri alınamadı" : "GBD henüz girmedi"}</div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {!picking && (
        <p className="mt-3 text-xs text-gbd-grey">
          Kaynaklar: Baltic Exchange, Drewry, Shanghai Shipping Exchange, VHBS, Harper Petersen, Toepfer. Bilgi amaçlıdır.
        </p>
      )}
    </Card>
  );
}
