"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { BUNKER_FEED_PORT, BUNKER_FEED_SOURCE, BUNKER_GRADES, BUNKER_PORTS, GRADE_INFO, type BunkerGrade, type FeedRow } from "@/lib/reference/bunkers";
import { inputClass } from "@/components/form";
import { Card, Muted } from "./card";
import { fmtDate, fmtNumber } from "./format";

export type BunkerRow = { id: number; port: string; grade: BunkerGrade; as_of: string; price: number };

// Prices GBD admins entered, plus the automatic world average (USDA feed).
export function useBunkerPrices(limit = 1500) {
  const [rows, setRows] = useState<BunkerRow[] | null>(null);
  useEffect(() => {
    const own = createClient()
      .from("bunker_prices")
      .select("id, port, grade, as_of, price")
      .order("as_of", { ascending: false })
      .limit(limit)
      .then(({ data }) => (data as BunkerRow[]) ?? []);
    const feed = fetch("/api/feeds/bunkers")
      .then((r) => (r.ok ? (r.json() as Promise<FeedRow[]>) : []))
      .catch(() => [] as FeedRow[]);
    Promise.all([own, feed]).then(([a, b]) =>
      setRows([...a, ...b.map((r, i) => ({ id: -1 - i, port: BUNKER_FEED_PORT, grade: r.grade, as_of: r.as_of, price: r.price }))]),
    );
  }, [limit]);
  return rows;
}

export function FeedNote() {
  return (
    <p className="text-xs text-gbd-grey">
      {BUNKER_FEED_PORT}: 20 büyük bunker limanının otomatik günlük ortalaması (HSFO = IFO 380), kaynak{" "}
      <a href={BUNKER_FEED_SOURCE.url} target="_blank" rel="noopener noreferrer" className="underline">
        {BUNKER_FEED_SOURCE.label}
      </a>
      . Diğer limanları GBD girer.
    </p>
  );
}

// Newest first, per port and grade.
export function seriesOf(rows: BunkerRow[]) {
  const map = new Map<string, BunkerRow[]>();
  for (const r of rows) {
    const k = `${r.port}|${r.grade}`;
    map.set(k, [...(map.get(k) ?? []), r]);
  }
  return map;
}

function ports(rows: BunkerRow[]) {
  const known = BUNKER_PORTS.map((p) => p.port);
  const extra = [...new Set(rows.map((r) => r.port))].filter((p) => !known.includes(p) && p !== BUNKER_FEED_PORT).sort();
  return [...known, ...extra, BUNKER_FEED_PORT].filter((p) => rows.some((r) => r.port === p));
}

function Spark({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 48},${14 - ((v - min) / span) * 12}`).join(" ");
  return (
    <svg viewBox="0 0 48 16" className="inline-block h-4 w-12 align-middle" aria-hidden>
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function Cell({ series, spark }: { series?: BunkerRow[]; spark: boolean }) {
  if (!series?.length) return <span className="text-gbd-line">-</span>;
  const [cur, prev] = series;
  const change = prev ? Number(cur.price) - Number(prev.price) : null;
  const color = !change ? "text-gbd-grey" : change > 0 ? "text-red-600" : "text-emerald-600";
  return (
    <span className="inline-flex items-center justify-end gap-2">
      {spark && (
        <span className={color}>
          <Spark values={series.slice(0, 20).reverse().map((r) => Number(r.price))} />
        </span>
      )}
      <span>
        <span className="block font-semibold tabular-nums">{fmtNumber(Number(cur.price), 0)}</span>
        <span className={`block text-[11px] tabular-nums ${color}`}>{change === null ? " " : `${change > 0 ? "+" : ""}${fmtNumber(change, 0)}`}</span>
      </span>
    </span>
  );
}

// Latest price per port and grade, with change since the previous entry.
export function BunkerTable({ rows, grades = [...BUNKER_GRADES], spark = true }: { rows: BunkerRow[]; grades?: BunkerGrade[]; spark?: boolean }) {
  const s = seriesOf(rows);
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-xs uppercase tracking-wide text-gbd-grey">
          <tr>
            <th className="pb-2 text-left">Liman</th>
            {grades.map((g) => (
              <th key={g} className="pb-2 pl-3 text-right" title={GRADE_INFO[g]}>
                {g}
              </th>
            ))}
            <th className="pb-2 pl-3 text-right">Tarih</th>
          </tr>
        </thead>
        <tbody>
          {ports(rows).map((port) => {
            const last = grades.map((g) => s.get(`${port}|${g}`)?.[0]?.as_of).filter(Boolean).sort().pop();
            return (
              <tr key={port} className="border-t border-gbd-line/70">
                <td className={`py-1.5 font-semibold ${port === BUNKER_FEED_PORT ? "text-gbd-blue" : "text-gbd-navy"}`}>{port}</td>
                {grades.map((g) => (
                  <td key={g} className="py-1.5 pl-3 text-right">
                    <Cell series={s.get(`${port}|${g}`)} spark={spark} />
                  </td>
                ))}
                <td className="py-1.5 pl-3 text-right text-xs text-gbd-grey">{last ? fmtDate(last, { day: "numeric", month: "short" }) : ""}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function BunkerCard() {
  const rows = useBunkerPrices(400);
  return (
    <Card title="Bunker fiyatları" action={<a href="/portal/bunkers" className="text-gbd-blue hover:underline">USD/ton · Tümü</a>}>
      {!rows ? (
        <Muted>Yükleniyor...</Muted>
      ) : rows.length === 0 ? (
        <Muted>Şu anda bunker fiyatı yok.</Muted>
      ) : (
        <BunkerTable rows={rows} grades={["VLSFO", "HSFO", "MGO"]} spark={false} />
      )}
    </Card>
  );
}

// Fuel cost of a voyage: sea days on the main fuel, port days on MGO.
export function BunkerCalculator({ rows }: { rows: BunkerRow[] }) {
  const s = seriesOf(rows);
  const portList = ports(rows);
  const [port, setPort] = useState(portList[0] ?? "");
  const [grade, setGrade] = useState<BunkerGrade>("VLSFO");
  const [seaDays, setSeaDays] = useState("12");
  const [seaCons, setSeaCons] = useState("28");
  const [portDays, setPortDays] = useState("4");
  const [portCons, setPortCons] = useState("3");
  const [manual, setManual] = useState<{ main: string; mgo: string }>({ main: "", mgo: "" });

  const mainPrice = Number(manual.main) || Number(s.get(`${port}|${grade}`)?.[0]?.price ?? 0);
  const mgoPrice = Number(manual.mgo) || Number(s.get(`${port}|MGO`)?.[0]?.price ?? 0);
  const result = useMemo(() => {
    const mainT = Number(seaDays) * Number(seaCons);
    const mgoT = Number(portDays) * Number(portCons);
    return { mainT, mgoT, cost: mainT * mainPrice + mgoT * mgoPrice };
  }, [seaDays, seaCons, portDays, portCons, mainPrice, mgoPrice]);

  const num = (v: string, set: (x: string) => void, label: string) => (
    <label className="block">
      <span className="text-xs font-medium text-gbd-grey">{label}</span>
      <input inputMode="decimal" value={v} onChange={(e) => set(e.target.value)} className={inputClass} />
    </label>
  );

  return (
    <Card title="Sefer bunker maliyeti">
      <div className="space-y-3 text-sm">
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-gbd-grey">Bunker limanı</span>
            <select value={port} onChange={(e) => setPort(e.target.value)} className={inputClass}>
              {portList.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-gbd-grey">Ana yakıt</span>
            <select value={grade} onChange={(e) => setGrade(e.target.value as BunkerGrade)} className={inputClass}>
              <option>VLSFO</option>
              <option>HSFO</option>
            </select>
          </label>
          {num(seaDays, setSeaDays, "Denizde gün")}
          {num(seaCons, setSeaCons, "Denizde tüketim (ton/gün)")}
          {num(portDays, setPortDays, "Limanda gün")}
          {num(portCons, setPortCons, "Limanda MGO (ton/gün)")}
          {num(manual.main, (v) => setManual((m) => ({ ...m, main: v })), `${grade} fiyatı (boş = ${fmtNumber(Number(s.get(`${port}|${grade}`)?.[0]?.price ?? 0), 0)})`)}
          {num(manual.mgo, (v) => setManual((m) => ({ ...m, mgo: v })), `MGO fiyatı (boş = ${fmtNumber(Number(s.get(`${port}|MGO`)?.[0]?.price ?? 0), 0)})`)}
        </div>
        <div className="rounded-lg bg-gbd-mist/60 p-3">
          <div className="flex justify-between">
            <span>
              {grade}: {fmtNumber(result.mainT, 1)} ton x {fmtNumber(mainPrice, 0)}
            </span>
            <span className="tabular-nums">USD {fmtNumber(result.mainT * mainPrice, 0)}</span>
          </div>
          <div className="flex justify-between">
            <span>
              MGO: {fmtNumber(result.mgoT, 1)} ton x {fmtNumber(mgoPrice, 0)}
            </span>
            <span className="tabular-nums">USD {fmtNumber(result.mgoT * mgoPrice, 0)}</span>
          </div>
          <div className="mt-1 flex justify-between border-t border-gbd-line pt-1 text-base font-bold text-gbd-navy">
            <span>Toplam bunker maliyeti</span>
            <span className="tabular-nums">USD {fmtNumber(result.cost, 0)}</span>
          </div>
        </div>
        <p className="text-xs text-gbd-grey">İpucu: denizde gün sayısını liman mesafeleri aracından alın.</p>
      </div>
    </Card>
  );
}
