"use client";

import { useState } from "react";
import { Card } from "./card";
import { AIS_AREAS } from "./ais-map";

const LAYERS: { id: string; label: string }[] = [
  { id: "wind", label: "Rüzgâr" },
  { id: "gust", label: "Hamle" },
  { id: "waves", label: "Dalga" },
  { id: "swell1", label: "Ölü dalga" },
  { id: "currents", label: "Akıntı" },
  { id: "rain", label: "Yağış" },
  { id: "visibility", label: "Görüş" },
  { id: "temp", label: "Sıcaklık" },
  { id: "pressure", label: "Basınç" },
];

// Windy.com weather map (free embed). Forecasts from ECMWF.
export function WindyMap({ height = 460, compact = false }: { height?: number; compact?: boolean }) {
  const [layer, setLayer] = useState("waves");
  const [areaId, setAreaId] = useState("turkey");
  const area = AIS_AREAS.find((a) => a.id === areaId) ?? AIS_AREAS[0];
  const zoom = Math.min(area.zoom, 10);
  const p = new URLSearchParams({
    lat: String(area.lat),
    lon: String(area.lon),
    detailLat: String(area.lat),
    detailLon: String(area.lon),
    zoom: String(zoom),
    level: "surface",
    overlay: layer,
    product: "ecmwf",
    menu: "",
    message: "true",
    marker: "",
    calendar: "now",
    pressure: "true",
    type: "map",
    location: "coordinates",
    detail: "",
    metricWind: "kt",
    metricTemp: "°C",
    radarRange: "-1",
  });

  return (
    <Card
      title="Hava durumu haritası"
      action={
        compact ? (
          <a href="/portal/weather" className="text-gbd-blue hover:underline">
            Tam ekran
          </a>
        ) : (
          "Windy · ECMWF"
        )
      }
    >
      <div className="mb-2 flex flex-wrap gap-1.5">
        {LAYERS.map((l) => (
          <button
            key={l.id}
            onClick={() => setLayer(l.id)}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${l.id === layer ? "bg-gbd-navy text-white" : "bg-gbd-mist text-gbd-navy hover:bg-gbd-line"}`}
          >
            {l.label}
          </button>
        ))}
      </div>
      {!compact && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {AIS_AREAS.map((a) => (
            <button
              key={a.id}
              onClick={() => setAreaId(a.id)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${a.id === areaId ? "border-gbd-navy text-gbd-navy" : "border-gbd-line text-gbd-grey hover:text-gbd-navy"}`}
            >
              {a.label}
            </button>
          ))}
        </div>
      )}
      <iframe
        title="Windy hava durumu haritası"
        src={`https://embed.windy.com/embed2.html?${p.toString()}`}
        className="w-full rounded-lg border border-gbd-line"
        style={{ height }}
        loading="lazy"
      />
    </Card>
  );
}
