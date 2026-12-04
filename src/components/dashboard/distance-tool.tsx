"use client";

import { useEffect, useState } from "react";
import type { DistanceResult, PortHit } from "@/lib/feeds/distance";
import { inputClass, primaryButton } from "@/components/form";
import { Card, Muted } from "./card";
import { fmtNumber } from "./format";

const AVOID = [
  { id: "suez", label: "Suez" },
  { id: "babelmandeb", label: "Red Sea" },
  { id: "panama", label: "Panama" },
  { id: "ormuz", label: "Hormuz" },
  { id: "malacca", label: "Malacca" },
  { id: "kiel", label: "Kiel" },
];

const PASSAGE_NAMES: Record<string, string> = {
  suez: "Suez Canal", panama: "Panama Canal", gibraltar: "Gibraltar", babelmandeb: "Bab-el-Mandeb",
  babalmandab: "Bab-el-Mandeb", bosporus: "Istanbul Strait", ormuz: "Hormuz", malacca: "Malacca",
  sunda: "Sunda", dover: "Dover Strait", kiel: "Kiel Canal", corinth: "Corinth Canal", bering: "Bering",
  magellan: "Magellan", cape_horn: "Cape Horn",
};

function PortPicker({ label, value, onChange }: { label: string; value: PortHit | null; onChange: (p: PortHit | null) => void }) {
  const [text, setText] = useState(value ? `${value.name} (${value.code})` : "");
  const [hits, setHits] = useState<PortHit[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const q = text.trim();
    if (q.length < 2 || (value && text === `${value.name} (${value.code})`)) return;
    const id = setTimeout(() => {
      fetch(`/api/ports?q=${encodeURIComponent(q)}`)
        .then((r) => r.json())
        .then((h: PortHit[]) => {
          setHits(h);
          setOpen(true);
        })
        .catch(() => {});
    }, 200);
    return () => clearTimeout(id);
  }, [text, value]);

  return (
    <label className="relative block">
      <span className="text-sm font-medium text-gbd-grey">{label}</span>
      <input
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(null);
        }}
        onFocus={() => hits.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Port name or UN/LOCODE"
        className={inputClass}
      />
      {open && hits.length > 0 && (
        <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-md border border-gbd-line bg-white shadow-lg">
          {hits.map((h) => (
            <li key={h.code}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(h);
                  setText(`${h.name} (${h.code})`);
                  setOpen(false);
                }}
                className="flex w-full justify-between px-3 py-2 text-left text-sm hover:bg-gbd-mist"
              >
                <span>{h.name}</span>
                <span className="text-gbd-grey">{h.country} · {h.code}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </label>
  );
}

// A small route sketch: the route line on a plain lat/lon grid.
function RouteSketch({ path }: { path: [number, number][] }) {
  const lons = path.map((p) => p[0]);
  const lats = path.map((p) => p[1]);
  const pad = 3;
  const minX = Math.min(...lons) - pad, maxX = Math.max(...lons) + pad;
  const minY = Math.min(...lats) - pad, maxY = Math.max(...lats) + pad;
  const w = 600, h = Math.max(160, Math.min(360, (600 * (maxY - minY)) / (maxX - minX || 1)));
  const x = (lon: number) => ((lon - minX) / (maxX - minX || 1)) * w;
  const y = (lat: number) => h - ((lat - minY) / (maxY - minY || 1)) * h;
  const d = path.map((p, i) => `${i ? "L" : "M"}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join(" ");
  const [s, e] = [path[0], path[path.length - 1]];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full rounded-lg bg-gbd-mist">
      <path d={d} fill="none" stroke="#262e67" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx={x(s[0])} cy={y(s[1])} r="6" fill="#e8b808" stroke="#262e67" strokeWidth="2" />
      <circle cx={x(e[0])} cy={y(e[1])} r="6" fill="#4c86ab" stroke="#262e67" strokeWidth="2" />
    </svg>
  );
}

export function DistanceTool({ compact = false }: { compact?: boolean }) {
  const [from, setFrom] = useState<PortHit | null>(null);
  const [to, setTo] = useState<PortHit | null>(null);
  const [speed, setSpeed] = useState("12");
  const [avoid, setAvoid] = useState<string[]>([]);
  const [result, setResult] = useState<DistanceResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function calc(e: React.FormEvent) {
    e.preventDefault();
    if (!from || !to) return setError("Choose both ports from the list.");
    setBusy(true);
    setError(null);
    const p = new URLSearchParams({ from: from.code, to: to.code, speed, avoid: avoid.join(",") });
    const res = await fetch(`/api/distance?${p}`);
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setResult(null);
      return setError(data.error ?? "No route found.");
    }
    setResult(data as DistanceResult);
  }

  return (
    <Card title="Port distances" action={compact ? <a href="/portal/distances" className="text-gbd-blue hover:underline">Open tool</a> : "Approximate sea distances"}>
      <form onSubmit={calc} className="space-y-3">
        <div className={`grid gap-3 ${compact ? "" : "md:grid-cols-2"}`}>
          <PortPicker label="From" value={from} onChange={setFrom} />
          <PortPicker label="To" value={to} onChange={setTo} />
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <label className="block w-28">
            <span className="text-sm font-medium text-gbd-grey">Speed (kn)</span>
            <input type="number" min="1" max="40" step="0.5" value={speed} onChange={(e) => setSpeed(e.target.value)} className={inputClass} />
          </label>
          {!compact && (
            <fieldset className="flex flex-wrap gap-3 pb-2 text-sm">
              <legend className="mb-1 text-sm font-medium text-gbd-grey">Avoid</legend>
              {AVOID.map((a) => (
                <label key={a.id} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={avoid.includes(a.id)}
                    onChange={(e) => setAvoid((cur) => (e.target.checked ? [...cur, a.id] : cur.filter((x) => x !== a.id)))}
                  />
                  {a.label}
                </label>
              ))}
            </fieldset>
          )}
          <button type="submit" disabled={busy} className={primaryButton}>
            {busy ? "Calculating..." : "Calculate"}
          </button>
        </div>
      </form>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      {result && (
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-gbd-navy p-4 text-white">
              <div className="text-xs uppercase tracking-wider text-gbd-gold">Distance</div>
              <div className="text-2xl font-extrabold tabular-nums">{fmtNumber(result.nm, 0)} nm</div>
            </div>
            <div className="rounded-lg bg-gbd-mist p-4">
              <div className="text-xs uppercase tracking-wider text-gbd-grey">At {speed} kn</div>
              <div className="text-2xl font-extrabold tabular-nums text-gbd-navy">{result.days === null ? "-" : `${fmtNumber(result.days, 1)} days`}</div>
            </div>
          </div>
          {result.passages.length > 0 && (
            <p className="text-sm">
              <span className="text-gbd-grey">Via </span>
              {result.passages.map((p) => PASSAGE_NAMES[p] ?? p).join(", ")}
            </p>
          )}
          {!compact && <RouteSketch path={result.path} />}
        </div>
      )}
      {!result && !error && <Muted>{compact ? "" : "Distances follow the Eurostat maritime network. Use them for estimates only, not for navigation or laytime."}</Muted>}
    </Card>
  );
}
