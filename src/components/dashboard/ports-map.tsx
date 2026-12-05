"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type { WeatherData } from "@/lib/feeds/weather";
import { CARGO_TR, CARGO_TYPES, REGION_COLORS, REGION_TR, TURKISH_PORTS, type CargoType, type Region, type TurkishPort } from "@/lib/reference/turkish-ports";
import { Card } from "./card";
import { fmtNumber } from "./format";
import { useJson } from "./use-json";
import { beaufort, compass } from "./weather-card";

const REGIONS = Object.keys(REGION_COLORS) as Region[];

function fold(s: string) {
  return s.replace(/[İIı]/g, "i").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
}

export function PortsMap() {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const [ready, setReady] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [regions, setRegions] = useState<Region[]>(REGIONS);
  const [cargo, setCargo] = useState<CargoType | "">("");
  const [q, setQ] = useState("");
  const { data: weather } = useJson<WeatherData>("/api/feeds/weather?set=map");

  const visible = useMemo(() => {
    const needle = fold(q.trim());
    return TURKISH_PORTS.filter(
      (p) =>
        regions.includes(p.region) &&
        (!cargo || p.types.includes(cargo)) &&
        (!needle || fold(`${p.name} ${p.terminals ?? ""} ${p.locode ?? ""}`).includes(needle)),
    );
  }, [regions, cargo, q]);

  const selected = TURKISH_PORTS.find((p) => p.id === selectedId) ?? null;

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled || !el.current) return;
      const map = L.map(el.current, { scrollWheelZoom: true, minZoom: 4 }).setView([39.2, 32.5], 6);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 15,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      mapRef.current = map;
      layerRef.current = L.layerGroup().addTo(map);
      setReady(true);
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Redraw the markers when the filter or the selection changes.
  useEffect(() => {
    if (!ready) return;
    import("leaflet").then((L) => {
      const layer = layerRef.current;
      if (!layer) return;
      layer.clearLayers();
      for (const p of visible) {
        const strait = p.types.length === 0;
        const active = p.id === selectedId;
        L.circleMarker([p.lat, p.lon], {
          radius: active ? 11 : strait ? 6 : 8,
          color: active ? "#e8b808" : "#ffffff",
          weight: active ? 4 : 2,
          fillColor: strait ? "#94a3b8" : REGION_COLORS[p.region],
          fillOpacity: 1,
        })
          .bindTooltip(p.name, { direction: "top", offset: [0, -6] })
          .on("click", () => setSelectedId(p.id))
          .addTo(layer);
      }
    });
  }, [ready, visible, selectedId]);

  function focus(p: TurkishPort) {
    setSelectedId(p.id);
    mapRef.current?.flyTo([p.lat, p.lon], Math.max(mapRef.current.getZoom(), 9), { duration: 0.8 });
  }

  const wx = selected ? weather?.ports.find((w) => w.port === selected.id) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        <div className="flex flex-wrap items-center gap-2">
          {REGIONS.map((r) => {
            const on = regions.includes(r);
            return (
              <button
                key={r}
                onClick={() => setRegions((cur) => (on ? cur.filter((x) => x !== r) : [...cur, r]))}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${on ? "border-gbd-navy bg-white" : "border-gbd-line bg-gbd-mist/50 text-gbd-grey line-through"}`}
              >
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: REGION_COLORS[r] }} />
                {REGION_TR[r]}
              </button>
            );
          })}
          <select value={cargo} onChange={(e) => setCargo(e.target.value as CargoType | "")} className="rounded-md border border-gbd-line px-2 py-1 text-sm">
            <option value="">Tüm yük türleri</option>
            {CARGO_TYPES.map((c) => (
              <option key={c} value={c}>{CARGO_TR[c]}</option>
            ))}
          </select>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Liman veya terminal ara" className="min-w-48 flex-1 rounded-md border border-gbd-line px-3 py-1 text-sm" />
        </div>
        <div ref={el} className="z-0 h-[600px] w-full rounded-xl border border-gbd-line" />
        <p className="text-xs text-gbd-grey">
          Ayrıntılar için bir limana tıklayın. Gri noktalar Türk Boğazlarıdır. Konumlar ve terminal listeleri yaklaşıktır;
          kullanmadan önce liman veya acenteyle teyit edin.
        </p>
      </div>

      <div className="space-y-4">
        {selected ? (
          <Card title={selected.name} action={REGION_TR[selected.region]}>
            <div className="space-y-3 text-sm">
              {selected.types.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {selected.types.map((t) => (
                    <span key={t} className="rounded bg-gbd-mist px-2 py-0.5 text-xs font-semibold text-gbd-navy">
                      {CARGO_TR[t]}
                    </span>
                  ))}
                </div>
              )}
              <p>{selected.notes}</p>
              {selected.terminals && (
                <p>
                  <span className="font-semibold text-gbd-navy">Terminaller: </span>
                  {selected.terminals}
                </p>
              )}
              <p className="text-xs text-gbd-grey">
                {selected.locode && <>UN/LOCODE {selected.locode} · </>}
                {selected.lat.toFixed(3)}N, {selected.lon.toFixed(3)}E
              </p>

              <div className="rounded-lg bg-gbd-mist/50 p-3">
                <div className="mb-1 text-xs font-bold uppercase tracking-wide text-gbd-grey">Şu anki hava</div>
                {wx && wx.windKn !== null ? (
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <div className="text-lg font-bold text-gbd-navy">{fmtNumber(wx.windKn, 0)} kn</div>
                      <div className="text-xs text-gbd-grey">
                        {compass(wx.windDir)} · Bft {beaufort(wx.windKn)}
                      </div>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-gbd-navy">{wx.waveM !== null ? `${fmtNumber(wx.waveM, 1)} m` : "-"}</div>
                      <div className="text-xs text-gbd-grey">dalga</div>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-gbd-navy">{wx.temperature !== null ? `${fmtNumber(wx.temperature, 0)}°C` : "-"}</div>
                      <div className="text-xs text-gbd-grey">hava</div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-gbd-grey">{weather ? "Bu nokta için veri yok." : "Yükleniyor..."}</p>
                )}
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
                {selected.locode && (
                  <a href={`/portal/distances?from=${selected.locode}&name=${encodeURIComponent(selected.name)}`} className="text-gbd-blue hover:underline">
                    Buradan mesafeler
                  </a>
                )}
                <a
                  href={`https://www.vesselfinder.com/?lat=${selected.lat}&lon=${selected.lon}&zoom=12`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gbd-blue hover:underline"
                >
                  Buradaki gemiler (VesselFinder)
                </a>
                <a
                  href={`https://www.marinetraffic.com/en/ais/home/centerx:${selected.lon}/centery:${selected.lat}/zoom:12`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gbd-blue hover:underline"
                >
                  MarineTraffic
                </a>
                <a
                  href={`https://www.windy.com/${selected.lat}/${selected.lon}?wind,${selected.lat},${selected.lon},10`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gbd-blue hover:underline"
                >
                  Windy
                </a>
              </div>
            </div>
          </Card>
        ) : (
          <Card title="Türk limanları">
            <p className="text-sm text-gbd-grey">Haritadan veya listeden bir liman seçin.</p>
          </Card>
        )}

        <Card title="Limanlar" action={`${visible.length}`}>
          <ul className="max-h-[360px] divide-y divide-gbd-line/70 overflow-auto text-sm">
            {visible.map((p) => (
              <li key={p.id}>
                <button onClick={() => focus(p)} className={`flex w-full items-center gap-2 py-1.5 text-left hover:text-gbd-blue ${p.id === selectedId ? "font-bold text-gbd-navy" : ""}`}>
                  <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.types.length ? REGION_COLORS[p.region] : "#94a3b8" }} />
                  <span className="truncate">{p.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
