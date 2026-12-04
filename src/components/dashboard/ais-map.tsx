"use client";

import { useState } from "react";
import { Card } from "./card";

// Live AIS positions from VesselFinder's free embeddable map. The map runs in
// a cross-origin frame, so it cannot see the portal's session or data.
export const AIS_AREAS: { id: string; label: string; lat: number; lon: number; zoom: number }[] = [
  { id: "turkey", label: "Turkish waters", lat: 39.0, lon: 32.0, zoom: 5 },
  { id: "bosphorus", label: "Istanbul Strait", lat: 41.08, lon: 29.05, zoom: 11 },
  { id: "marmara", label: "Sea of Marmara", lat: 40.7, lon: 28.2, zoom: 8 },
  { id: "dardanelles", label: "Canakkale Strait", lat: 40.2, lon: 26.4, zoom: 10 },
  { id: "izmit", label: "Izmit Bay", lat: 40.74, lon: 29.6, zoom: 11 },
  { id: "aegean", label: "Aliaga / Izmir", lat: 38.6, lon: 26.9, zoom: 9 },
  { id: "mersin", label: "Mersin", lat: 36.75, lon: 34.65, zoom: 10 },
  { id: "iskenderun", label: "Iskenderun Bay", lat: 36.7, lon: 36.0, zoom: 9 },
  { id: "blacksea", label: "Black Sea", lat: 43.0, lon: 34.0, zoom: 6 },
  { id: "eastmed", label: "Eastern Med", lat: 34.5, lon: 30.0, zoom: 6 },
];

function vesselFinderUrl(a: (typeof AIS_AREAS)[number], height: number) {
  const p = new URLSearchParams({
    zoom: String(a.zoom),
    lat: String(a.lat),
    lon: String(a.lon),
    width: "100%",
    height: String(height),
    names: "true",
    mmsi: "0",
    track: "false",
    fleet: "false",
    fleet_name: "false",
    fleet_hide_old_positions: "false",
    clicktoact: "false",
    store_pos: "false",
    ra: "",
  });
  return `https://www.vesselfinder.com/aismap?${p.toString()}`;
}

export function AisMap({ height = 460, compact = false }: { height?: number; compact?: boolean }) {
  const [areaId, setAreaId] = useState("bosphorus");
  const area = AIS_AREAS.find((a) => a.id === areaId) ?? AIS_AREAS[0];
  const marineTraffic = `https://www.marinetraffic.com/en/ais/home/centerx:${area.lon}/centery:${area.lat}/zoom:${area.zoom}`;

  return (
    <Card
      title="Live AIS"
      action={
        <span className="flex gap-3">
          <a href={marineTraffic} target="_blank" rel="noopener noreferrer" className="text-gbd-blue hover:underline">
            MarineTraffic
          </a>
          {compact && (
            <a href="/portal/ais" className="text-gbd-blue hover:underline">
              Full screen
            </a>
          )}
        </span>
      }
    >
      <div className="mb-3 flex flex-wrap gap-1.5">
        {AIS_AREAS.map((a) => (
          <button
            key={a.id}
            onClick={() => setAreaId(a.id)}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              a.id === areaId ? "bg-gbd-navy text-white" : "bg-gbd-mist text-gbd-navy hover:bg-gbd-line"
            }`}
          >
            {a.label}
          </button>
        ))}
      </div>
      <iframe
        key={area.id}
        title={`AIS map: ${area.label}`}
        src={vesselFinderUrl(area, height)}
        className="w-full rounded-lg border border-gbd-line"
        style={{ height }}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
      />
      <p className="mt-2 text-xs text-gbd-grey">Map and vessel data by VesselFinder.</p>
    </Card>
  );
}
