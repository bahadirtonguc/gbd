"use client";

import { useState } from "react";
import { Card } from "./card";

// Live AIS positions from VesselFinder's free embeddable map. The map runs in
// a cross-origin frame, so it cannot see the portal's session or data.
export const AIS_AREAS: { id: string; label: string; lat: number; lon: number; zoom: number }[] = [
  { id: "turkey", label: "Türk suları", lat: 39.0, lon: 32.0, zoom: 5 },
  { id: "bosphorus", label: "İstanbul Boğazı", lat: 41.08, lon: 29.05, zoom: 11 },
  { id: "marmara", label: "Marmara Denizi", lat: 40.7, lon: 28.2, zoom: 8 },
  { id: "dardanelles", label: "Çanakkale Boğazı", lat: 40.2, lon: 26.4, zoom: 10 },
  { id: "izmit", label: "İzmit Körfezi", lat: 40.74, lon: 29.6, zoom: 11 },
  { id: "aegean", label: "Aliağa / İzmir", lat: 38.6, lon: 26.9, zoom: 9 },
  { id: "mersin", label: "Mersin", lat: 36.75, lon: 34.65, zoom: 10 },
  { id: "iskenderun", label: "İskenderun Körfezi", lat: 36.7, lon: 36.0, zoom: 9 },
  { id: "blacksea", label: "Karadeniz", lat: 43.0, lon: 34.0, zoom: 6 },
  { id: "eastmed", label: "Doğu Akdeniz", lat: 34.5, lon: 30.0, zoom: 6 },
];

type Area = (typeof AIS_AREAS)[number];
type Provider = "vesselfinder" | "marinetraffic";

// VesselFinder rejects map URLs without `ra`, the address of the page the map is embedded in.
function vesselFinderUrl(a: Area, height: number) {
  const page = typeof window === "undefined" ? "https://gbd-portal.vercel.app/portal" : window.location.origin + window.location.pathname;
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
    ra: page,
  });
  return `https://www.vesselfinder.com/aismap?${p.toString()}`;
}

function marineTrafficUrl(a: Area) {
  return (
    `https://www.marinetraffic.com/en/ais/embed/zoom:${a.zoom}/centery:${a.lat}/centerx:${a.lon}` +
    "/maptype:4/shownames:true/mmsi:0/shipid:0/fleet:/fleet_id:/vtypes:/showmenu:true/remember:false"
  );
}

export function AisMap({ height = 460, compact = false }: { height?: number; compact?: boolean }) {
  const [areaId, setAreaId] = useState("turkey");
  const [provider, setProvider] = useState<Provider>("vesselfinder");
  const area = AIS_AREAS.find((a) => a.id === areaId) ?? AIS_AREAS[0];
  const marineTraffic = `https://www.marinetraffic.com/en/ais/home/centerx:${area.lon}/centery:${area.lat}/zoom:${area.zoom}`;

  return (
    <Card
      title="Canlı AIS"
      action={
        <span className="flex gap-3">
          <a href={marineTraffic} target="_blank" rel="noopener noreferrer" className="text-gbd-blue hover:underline">
            MarineTraffic
          </a>
          {compact && (
            <a href="/portal/ais" className="text-gbd-blue hover:underline">
              Tam ekran
            </a>
          )}
        </span>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 inline-flex overflow-hidden rounded-md border border-gbd-navy text-xs font-bold uppercase">
          {(["vesselfinder", "marinetraffic"] as Provider[]).map((p) => (
            <button
              key={p}
              onClick={() => setProvider(p)}
              className={`px-2.5 py-1 ${provider === p ? "bg-gbd-navy text-white" : "text-gbd-navy hover:bg-gbd-mist"}`}
            >
              {p === "vesselfinder" ? "VesselFinder" : "MarineTraffic"}
            </button>
          ))}
        </span>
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
        key={`${provider}-${area.id}`}
        title={`AIS haritası: ${area.label}`}
        src={provider === "vesselfinder" ? vesselFinderUrl(area, height) : marineTrafficUrl(area)}
        className="w-full rounded-lg border border-gbd-line"
        style={{ height }}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
      />
      <p className="mt-2 text-xs text-gbd-grey">
        Harita ve gemi verileri: {provider === "vesselfinder" ? "VesselFinder" : "MarineTraffic"}. Harita boş kalırsa sağlayıcıyı
        değiştirin veya MarineTraffic’te açın.
      </p>
    </Card>
  );
}
