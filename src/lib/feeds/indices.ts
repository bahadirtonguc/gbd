import { cacheLife } from "next/cache";
import {
  parseContex,
  parseHandybulk,
  parseHarpex,
  parseHsnBdi,
  parseSse,
  parseWci,
  type IndexPoint,
} from "./index-parsers";

// Freight index values read from public pages. Each source is cached on its
// own; a failing source is reported and skipped, never cached.

export type IndexFeed = { points: IndexPoint[]; sources: { name: string; ok: boolean; count: number }[] };

const UA = { "user-agent": "Mozilla/5.0 (compatible; GBD portal)" };

async function get(url: string): Promise<string> {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return res.text();
}

function nonEmpty(points: IndexPoint[], name: string): IndexPoint[] {
  if (points.length === 0) throw new Error(`${name}: no values`);
  return points;
}

async function handybulk() {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 3 * 3600, expire: 86400 * 3 });
  return nonEmpty(parseHandybulk(await get("https://www.handybulk.com/baltic-dry-index/")), "HandyBulk");
}

async function hsnBdi() {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 3 * 3600, expire: 86400 * 3 });
  return nonEmpty(parseHsnBdi(await get("https://www.hellenicshippingnews.com/?s=baltic+dry+index&feed=rss2")), "HSN");
}

async function contex() {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 6 * 3600, expire: 86400 * 10 });
  return nonEmpty(parseContex(await get("https://www.vhbs.de/index.php?id=5")), "VHBS");
}

async function harpex() {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 6 * 3600, expire: 86400 * 10 });
  return nonEmpty(parseHarpex(await get("https://www.harperpetersen.com/container")), "Harper Petersen");
}

async function wci() {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 6 * 3600, expire: 86400 * 10 });
  const url = "https://www.drewry.co.uk/supply-chain-advisors/supply-chain-expertise/world-container-index-assessed-by-drewry";
  return nonEmpty(parseWci(await get(url)), "Drewry");
}

async function sse(code: "SCFI" | "CCFI") {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 6 * 3600, expire: 86400 * 10 });
  const text = await get(`https://en.sse.net.cn/currentIndex?indexName=${code.toLowerCase()}`);
  return nonEmpty(parseSse(JSON.parse(text), code), code);
}

const SOURCES: [string, () => Promise<IndexPoint[]>][] = [
  ["HandyBulk (Baltic kuru yük)", handybulk],
  ["Hellenic Shipping News (BDI)", hsnBdi],
  ["Drewry WCI", wci],
  ["Shanghai Shipping Exchange SCFI", () => sse("SCFI")],
  ["Shanghai Shipping Exchange CCFI", () => sse("CCFI")],
  ["VHBS New ConTex", contex],
  ["Harper Petersen HARPEX", harpex],
];

export async function getIndexFeed(): Promise<IndexFeed> {
  const results = await Promise.allSettled(SOURCES.map(([, fn]) => fn()));
  const seen = new Map<string, IndexPoint>();
  const sources = results.map((r, i) => {
    const points = r.status === "fulfilled" ? r.value : [];
    for (const p of points) {
      const key = `${p.code}|${p.as_of}`;
      if (!seen.has(key)) seen.set(key, p);
    }
    return { name: SOURCES[i][0], ok: r.status === "fulfilled", count: points.length };
  });
  const points = [...seen.values()].sort((a, b) => (a.as_of < b.as_of ? 1 : -1));
  return { points, sources };
}
