"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

// The sea route on an OpenStreetMap base map.
export function RouteMap({ path, from, to }: { path: [number, number][]; from: string; to: string }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let map: import("leaflet").Map | null = null;
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled || !el.current) return;
      map = L.map(el.current, { worldCopyJump: true, scrollWheelZoom: false });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 12,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      // Leaflet wants [lat, lon]. Keep longitudes continuous across the date line.
      const pts: [number, number][] = [];
      for (const [lon, lat] of path) {
        let x = lon;
        const prev = pts[pts.length - 1];
        if (prev) while (x - prev[1] > 180) x -= 360;
        if (prev) while (prev[1] - x > 180) x += 360;
        pts.push([lat, x]);
      }
      const line = L.polyline(pts, { color: "#262e67", weight: 3 }).addTo(map);
      const dot = (p: [number, number], color: string, label: string) =>
        L.circleMarker(p, { radius: 7, color: "#262e67", weight: 2, fillColor: color, fillOpacity: 1 }).bindTooltip(label).addTo(map!);
      dot(pts[0], "#e8b808", from);
      dot(pts[pts.length - 1], "#4c86ab", to);
      map.fitBounds(line.getBounds(), { padding: [24, 24] });
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [path, from, to]);

  return <div ref={el} className="z-0 h-[420px] w-full rounded-lg border border-gbd-line" />;
}
