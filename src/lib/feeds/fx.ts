import { cacheLife } from "next/cache";

// Daily exchange rates against the Turkish lira.
// Source: the Central Bank of the Republic of Turkey (TCMB) daily bulletin.
// If TCMB cannot be reached, a public market feed is used instead.

export type FxRate = { code: string; name: string; buying: number | null; selling: number | null };
export type FxData = { source: string; date: string | null; rates: FxRate[]; eurUsd: number | null };

const WANTED = ["USD", "EUR", "GBP", "CHF", "JPY", "CNY", "SAR", "RUB", "NOK", "DKK", "SEK", "AED"];

function tag(block: string, name: string): string | null {
  const m = block.match(new RegExp(`<${name}>([^<]*)</${name}>`));
  return m ? m[1].trim() : null;
}

function num(s: string | null): number | null {
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

async function fromTcmb(): Promise<FxData> {
  const res = await fetch("https://www.tcmb.gov.tr/kurlar/today.xml", { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`TCMB ${res.status}`);
  const xml = await res.text();
  const date = xml.match(/Date="([^"]+)"/)?.[1] ?? null; // MM/DD/YYYY
  const rates: FxRate[] = [];
  for (const m of xml.matchAll(/<Currency[^>]*CurrencyCode="([A-Z]{3})"[^>]*>([\s\S]*?)<\/Currency>/g)) {
    const [, code, block] = m;
    if (!WANTED.includes(code)) continue;
    const unit = Number(tag(block, "Unit") ?? "1") || 1;
    const buying = num(tag(block, "ForexBuying"));
    const selling = num(tag(block, "ForexSelling"));
    rates.push({
      code,
      name: tag(block, "CurrencyName") ?? code,
      buying: buying === null ? null : buying / unit,
      selling: selling === null ? null : selling / unit,
    });
  }
  if (rates.length === 0) throw new Error("TCMB: no rates");
  rates.sort((a, b) => WANTED.indexOf(a.code) - WANTED.indexOf(b.code));
  const usd = rates.find((r) => r.code === "USD")?.selling;
  const eur = rates.find((r) => r.code === "EUR")?.selling;
  let isoDate: string | null = null;
  if (date) {
    const [mm, dd, yyyy] = date.split("/");
    isoDate = `${yyyy}-${mm}-${dd}`;
  }
  return { source: "TCMB", date: isoDate, rates, eurUsd: usd && eur ? eur / usd : null };
}

async function fromMarketFeed(): Promise<FxData> {
  const res = await fetch("https://open.er-api.com/v6/latest/TRY", { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`er-api ${res.status}`);
  const data = (await res.json()) as { rates: Record<string, number>; time_last_update_utc?: string };
  const rates: FxRate[] = WANTED.filter((c) => data.rates[c]).map((code) => {
    const v = 1 / data.rates[code];
    return { code, name: code, buying: v, selling: v };
  });
  const usd = data.rates.USD ? 1 / data.rates.USD : null;
  const eur = data.rates.EUR ? 1 / data.rates.EUR : null;
  const date = data.time_last_update_utc ? new Date(data.time_last_update_utc).toISOString().slice(0, 10) : null;
  return { source: "Market rates", date, rates, eurUsd: usd && eur ? eur / usd : null };
}

export async function getFx(): Promise<FxData> {
  "use cache";
  cacheLife({ stale: 900, revalidate: 1800, expire: 86400 });
  // Throws when both sources fail, so a failure is never cached.
  try {
    return await fromTcmb();
  } catch {
    return await fromMarketFeed();
  }
}

export const FX_UNAVAILABLE: FxData = { source: "unavailable", date: null, rates: [], eurUsd: null };
