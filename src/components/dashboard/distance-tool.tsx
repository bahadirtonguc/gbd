"use client";

import { trError } from "@/lib/errors";
import { useEffect, useState } from "react";
import type { DistanceResult, PortHit } from "@/lib/feeds/distance";
import { inputClass, primaryButton } from "@/components/form";
import { Card, Muted } from "./card";
import { fmtNumber } from "./format";
import { RouteMap } from "./route-map";

const AVOID = [
  { id: "suez", label: "Süveyş" },
  { id: "babelmandeb", label: "Kızıldeniz" },
  { id: "panama", label: "Panama" },
  { id: "ormuz", label: "Hürmüz" },
  { id: "malacca", label: "Malacca" },
  { id: "kiel", label: "Kiel" },
];

const PASSAGE_NAMES: Record<string, string> = {
  suez: "Süveyş Kanalı", panama: "Panama Kanalı", gibraltar: "Cebelitarık", babelmandeb: "Bab-el-Mandeb",
  babalmandab: "Bab-el-Mandeb", bosporus: "İstanbul Boğazı", ormuz: "Hürmüz", malacca: "Malakka",
  sunda: "Sunda", dover: "Dover Boğazı", kiel: "Kiel Kanalı", corinth: "Korint Kanalı", bering: "Bering",
  magellan: "Macellan", cape_horn: "Horn Burnu",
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
        placeholder="Liman adı veya UN/LOCODE"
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

export function DistanceTool({ compact = false, initialFrom = null }: { compact?: boolean; initialFrom?: PortHit | null }) {
  const [from, setFrom] = useState<PortHit | null>(initialFrom);
  const [to, setTo] = useState<PortHit | null>(null);
  const [speed, setSpeed] = useState("12");
  const [avoid, setAvoid] = useState<string[]>([]);
  const [result, setResult] = useState<DistanceResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function calc(e: React.FormEvent) {
    e.preventDefault();
    if (!from || !to) return setError("İki limanı da listeden seçin.");
    setBusy(true);
    setError(null);
    const p = new URLSearchParams({ from: from.code, to: to.code, speed, avoid: avoid.join(",") });
    const res = await fetch(`/api/distance?${p}`);
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setResult(null);
      return setError(data.error ?? "Rota bulunamadı.");
    }
    setResult(data as DistanceResult);
  }

  return (
    <Card title="Liman mesafeleri" action={compact ? <a href="/portal/distances" className="text-gbd-blue hover:underline">Aracı aç</a> : "Yaklaşık deniz mesafeleri"}>
      <form onSubmit={calc} className="space-y-3">
        <div className={`grid gap-3 ${compact ? "" : "md:grid-cols-2"}`}>
          <PortPicker label="Nereden" value={from} onChange={setFrom} />
          <PortPicker label="Nereye" value={to} onChange={setTo} />
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <label className="block w-28">
            <span className="text-sm font-medium text-gbd-grey">Hız (knot)</span>
            <input type="number" min="1" max="40" step="0.5" value={speed} onChange={(e) => setSpeed(e.target.value)} className={inputClass} />
          </label>
          {!compact && (
            <fieldset className="flex flex-wrap gap-3 pb-2 text-sm">
              <legend className="mb-1 text-sm font-medium text-gbd-grey">Kaçınılacak geçiş</legend>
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
            {busy ? "Hesaplanıyor..." : "Hesapla"}
          </button>
        </div>
      </form>

      {error && <p className="mt-3 text-sm text-red-600">{trError(error)}</p>}
      {result && (
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-gbd-navy p-4 text-white">
              <div className="text-xs uppercase tracking-wider text-gbd-gold">Mesafe</div>
              <div className="text-2xl font-extrabold tabular-nums">{fmtNumber(result.nm, 0)} nm</div>
            </div>
            <div className="rounded-lg bg-gbd-mist p-4">
              <div className="text-xs uppercase tracking-wider text-gbd-grey">At {speed} kn</div>
              <div className="text-2xl font-extrabold tabular-nums text-gbd-navy">{result.days === null ? "-" : `${fmtNumber(result.days, 1)} days`}</div>
            </div>
          </div>
          {result.passages.length > 0 && (
            <p className="text-sm">
              <span className="text-gbd-grey">Geçiş: </span>
              {result.passages.map((p) => PASSAGE_NAMES[p] ?? p).join(", ")}
            </p>
          )}
          {!compact && <RouteMap path={result.path} from={result.from.name} to={result.to.name} />}
        </div>
      )}
      {!result && !error && <Muted>{compact ? "" : "Mesafeler Eurostat deniz ağına göre hesaplanır. Yalnızca tahmin içindir; seyir veya laytime hesabında kullanmayın."}</Muted>}
    </Card>
  );
}
