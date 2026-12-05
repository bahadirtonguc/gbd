"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, Muted } from "./card";
import { fmtDate, fmtNumber } from "./format";

export const INDEX_LABELS: Record<string, string> = {
  BDI: "Baltic Dry Index",
  BCI: "Capesize",
  BPI: "Panamax",
  BSI: "Supramax",
  BHSI: "Handysize",
  BDTI: "Dirty Tanker",
  BCTI: "Clean Tanker",
};
export const INDEX_CODES = Object.keys(INDEX_LABELS);

type Row = { code: string; as_of: string; value: number };

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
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

export function IndicesCard() {
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    createClient()
      .from("market_indices")
      .select("code, as_of, value")
      .order("as_of", { ascending: false })
      .limit(INDEX_CODES.length * 30)
      .then(({ data }) => setRows((data as Row[]) ?? []));
  }, []);

  const byCode = new Map<string, Row[]>();
  for (const r of rows ?? []) byCode.set(r.code, [...(byCode.get(r.code) ?? []), r]);
  const latest = rows?.[0]?.as_of;

  return (
    <Card title="Navlun endeksleri" action={latest ? `Baltic Exchange · ${fmtDate(latest)}` : undefined}>
      {!rows ? (
        <Muted>Yükleniyor...</Muted>
      ) : rows.length === 0 ? (
        <Muted>Henüz endeks değeri girilmedi. Günlük kapanış değerlerini GBD yöneticileri ekler.</Muted>
      ) : (
        <ul className="divide-y divide-gbd-line/70 text-sm">
          {INDEX_CODES.filter((c) => byCode.has(c)).map((code) => {
            const series = byCode.get(code)!;
            const [cur, prev] = series;
            const change = prev ? Number(cur.value) - Number(prev.value) : null;
            const pct = change !== null && prev && Number(prev.value) ? (change / Number(prev.value)) * 100 : null;
            const color = change === null || change === 0 ? "text-gbd-grey" : change > 0 ? "text-emerald-600" : "text-red-600";
            return (
              <li key={code} className="flex items-center gap-3 py-2">
                <div className="w-28">
                  <div className="font-bold text-gbd-navy">{code}</div>
                  <div className="text-xs text-gbd-grey">{INDEX_LABELS[code]}</div>
                </div>
                <span className={color}>
                  <Sparkline values={series.slice(0, 20).reverse().map((r) => Number(r.value))} />
                </span>
                <div className="ml-auto text-right">
                  <div className="font-semibold tabular-nums">{fmtNumber(Number(cur.value), 0)}</div>
                  <div className={`text-xs tabular-nums ${color}`}>
                    {change === null ? "" : `${change > 0 ? "+" : ""}${fmtNumber(change, 0)} (${fmtNumber(pct, 1)}%)`}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
