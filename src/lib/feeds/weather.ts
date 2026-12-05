import { cacheLife } from "next/cache";
import { TURKISH_PORTS } from "@/lib/reference/turkish-ports";

// Current wind and sea state off the main Turkish ports.
// Source: Open-Meteo weather and marine forecasts (free, no key).

export type PortWeather = {
  port: string;
  temperature: number | null;
  windKn: number | null;
  gustKn: number | null;
  windDir: number | null;
  waveM: number | null;
  weatherCode: number | null;
};
export type WeatherData = { updated: string | null; ports: PortWeather[] };

// Points just off each port, in open water, so the marine model has data.
export const WEATHER_PORTS: { port: string; lat: number; lon: number }[] = [
  { port: "Istanbul", lat: 40.95, lon: 28.98 },
  { port: "Canakkale", lat: 40.12, lon: 26.35 },
  { port: "Izmit", lat: 40.72, lon: 29.45 },
  { port: "Aliaga", lat: 38.82, lon: 26.88 },
  { port: "Izmir", lat: 38.5, lon: 26.95 },
  { port: "Antalya", lat: 36.8, lon: 30.7 },
  { port: "Mersin", lat: 36.72, lon: 34.7 },
  { port: "Iskenderun", lat: 36.62, lon: 36.05 },
  { port: "Samsun", lat: 41.38, lon: 36.4 },
  { port: "Trabzon", lat: 41.05, lon: 39.75 },
];

type OpenMeteo = { current?: Record<string, number | string | null> };

function asList(data: OpenMeteo | OpenMeteo[]): OpenMeteo[] {
  return Array.isArray(data) ? data : [data];
}

function n(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

export async function getPortWeather(): Promise<WeatherData> {
  "use cache";
  cacheLife({ stale: 600, revalidate: 1800, expire: 21600 });
  return fetchWeather(WEATHER_PORTS);
}

// Every port on the Turkish ports map, keyed by the port's id.
export async function getMapPortWeather(): Promise<WeatherData> {
  "use cache";
  cacheLife({ stale: 600, revalidate: 1800, expire: 21600 });
  return fetchWeather(TURKISH_PORTS.map((p) => ({ port: p.id, lat: p.lat, lon: p.lon })));
}

async function fetchWeather(points: { port: string; lat: number; lon: number }[]): Promise<WeatherData> {
  const WEATHER_PORTS = points;
  const lat = WEATHER_PORTS.map((p) => p.lat).join(",");
  const lon = WEATHER_PORTS.map((p) => p.lon).join(",");
  const opts = { signal: AbortSignal.timeout(8000) };

  const [wx, sea] = await Promise.all([
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        "&current=temperature_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code&wind_speed_unit=kn&timezone=UTC",
      opts,
    )
      .then((r) => (r.ok ? (r.json() as Promise<OpenMeteo | OpenMeteo[]>) : null))
      .catch(() => null),
    fetch(`https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lon}&current=wave_height&timezone=UTC`, opts)
      .then((r) => (r.ok ? (r.json() as Promise<OpenMeteo | OpenMeteo[]>) : null))
      .catch(() => null),
  ]);

  if (!wx && !sea) throw new Error("Open-Meteo not reachable"); // not cached
  const w = wx ? asList(wx) : [];
  const s = sea ? asList(sea) : [];
  const updated = (w[0]?.current?.time as string | undefined) ?? null;

  return {
    updated: updated ? `${updated}Z` : null,
    ports: WEATHER_PORTS.map((p, i) => ({
      port: p.port,
      temperature: n(w[i]?.current?.temperature_2m),
      windKn: n(w[i]?.current?.wind_speed_10m),
      gustKn: n(w[i]?.current?.wind_gusts_10m),
      windDir: n(w[i]?.current?.wind_direction_10m),
      waveM: n(s[i]?.current?.wave_height),
      weatherCode: n(w[i]?.current?.weather_code),
    })),
  };
}
