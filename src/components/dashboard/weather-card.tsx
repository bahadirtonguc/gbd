"use client";

import type { WeatherData } from "@/lib/feeds/weather";
import { Card, Muted } from "./card";
import { fmtNumber } from "./format";
import { useJson } from "./use-json";

const DIRS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
export function compass(deg: number | null) {
  return deg === null ? "" : DIRS[Math.round(deg / 45) % 8];
}

// Beaufort force from wind speed in knots.
export function beaufort(kn: number | null): number | null {
  if (kn === null) return null;
  const limits = [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64];
  const f = limits.findIndex((l) => kn < l);
  return f === -1 ? 12 : f;
}

export function WeatherCard() {
  const { data, error } = useJson<WeatherData>("/api/feeds/weather");
  return (
    <Card
      title="Port weather"
      action={
        data?.updated
          ? new Date(data.updated).toLocaleTimeString("en-GB", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" }) + " TRT"
          : undefined
      }
    >
      {error ? (
        <Muted>Weather is not available right now.</Muted>
      ) : !data ? (
        <Muted>Loading...</Muted>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-gbd-grey">
              <th className="pb-2 font-semibold">Port</th>
              <th className="pb-2 text-right font-semibold">Wind</th>
              <th className="pb-2 text-right font-semibold">Bft</th>
              <th className="pb-2 text-right font-semibold">Wave</th>
              <th className="pb-2 text-right font-semibold">Air</th>
            </tr>
          </thead>
          <tbody>
            {data.ports.map((p) => {
              const bft = beaufort(p.windKn);
              return (
                <tr key={p.port} className="border-t border-gbd-line/70">
                  <td className="py-1.5 font-semibold text-gbd-navy">{p.port}</td>
                  <td className="py-1.5 text-right tabular-nums">
                    {p.windKn === null ? "-" : `${compass(p.windDir)} ${Math.round(p.windKn)} kn`}
                  </td>
                  <td className={`py-1.5 text-right font-bold tabular-nums ${bft !== null && bft >= 7 ? "text-red-600" : bft !== null && bft >= 5 ? "text-amber-600" : ""}`}>
                    {bft ?? "-"}
                  </td>
                  <td className="py-1.5 text-right tabular-nums">{p.waveM === null ? "-" : `${fmtNumber(p.waveM, 1)} m`}</td>
                  <td className="py-1.5 text-right tabular-nums">{p.temperature === null ? "-" : `${Math.round(p.temperature)}°C`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <p className="mt-3 text-xs text-gbd-grey">Model data from Open-Meteo. Not for navigation.</p>
    </Card>
  );
}
