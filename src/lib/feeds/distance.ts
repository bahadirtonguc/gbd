import { seaRoute, type Passage } from "searoute-ts";
import { PORTS, lookupPort } from "searoute-ts/ports";

// Port-to-port sea distances on the Eurostat maritime network (approximate:
// suitable for estimates, not for navigation or charter party calculations).

export type PortHit = { code: string; name: string; country: string };

export const AVOIDABLE: { id: Passage; label: string }[] = [
  { id: "suez", label: "Suez Canal" },
  { id: "panama", label: "Panama Canal" },
  { id: "babelmandeb", label: "Bab-el-Mandeb (Red Sea)" },
  { id: "ormuz", label: "Strait of Hormuz" },
  { id: "malacca", label: "Strait of Malacca" },
  { id: "kiel", label: "Kiel Canal" },
];

function fold(s: string): string {
  return s
    .replace(/[İIı]/g, "i")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "");
}

const INDEX = Object.entries(PORTS).map(([code, p]) => ({
  code,
  name: p.name,
  country: p.country,
  key: `${fold(p.name)} ${code.toLowerCase()} ${fold(p.country)}`,
}));

export function searchPorts(q: string, limit = 12): PortHit[] {
  const needle = fold(q.trim());
  if (!needle) return [];
  const starts: PortHit[] = [];
  const contains: PortHit[] = [];
  for (const p of INDEX) {
    const name = fold(p.name);
    if (name.startsWith(needle) || p.code.toLowerCase() === needle) starts.push(p);
    else if (p.key.includes(needle)) contains.push(p);
    if (starts.length >= limit) break;
  }
  return [...starts, ...contains].slice(0, limit).map(({ code, name, country }) => ({ code, name, country }));
}

export type DistanceResult = {
  from: PortHit;
  to: PortHit;
  nm: number;
  days: number | null;
  passages: string[];
  path: [number, number][];
};

export function portDistance(from: string, to: string, speedKnots: number | null, avoid: Passage[]): DistanceResult {
  const a = lookupPort(from);
  const b = lookupPort(to);
  if (!a || !b) throw new Error("Unknown port code");
  const route = seaRoute(a.coordinates, b.coordinates, {
    units: "nauticalmiles",
    restrictions: avoid,
    speedKnots: speedKnots ?? undefined,
    returnPassages: true,
  });
  const coords = route.geometry.coordinates as [number, number][];
  // Thin the line for the map: about 300 points is plenty.
  const step = Math.max(1, Math.ceil(coords.length / 300));
  const path = coords.filter((_, i) => i % step === 0 || i === coords.length - 1);
  return {
    from: { code: a.code, name: a.name, country: a.country },
    to: { code: b.code, name: b.name, country: b.country },
    nm: Math.round(route.properties.length),
    days: route.properties.durationHours ? Math.round((route.properties.durationHours / 24) * 10) / 10 : null,
    passages: route.properties.passages ?? [],
    path,
  };
}
