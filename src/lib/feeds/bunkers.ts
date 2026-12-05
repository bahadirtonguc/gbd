import { cacheLife } from "next/cache";

// Global average bunker prices (average of 20 major bunkering ports), from
// the USDA AgTransport open data portal, which republishes Ship & Bunker's
// daily averages. USD per metric tonne. The dataset can lag by weeks.

import type { FeedRow } from "@/lib/reference/bunkers";

type UsdaRow = {
  day?: string;
  vlsfo_fuel_oil_imo_2020_grade_0_5?: string;
  marine_gas_oil?: string;
  intermdiate_fuel_oil_380cst?: string;
};

export async function getGlobalBunkers(): Promise<FeedRow[]> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 21600, expire: 86400 * 3 });
  const url =
    "https://agtransport.usda.gov/resource/4v3x-mj86.json?$order=day%20DESC&$limit=90" +
    "&$select=day,vlsfo_fuel_oil_imo_2020_grade_0_5,marine_gas_oil,intermdiate_fuel_oil_380cst";
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`USDA ${res.status}`); // not cached
  const rows = (await res.json()) as UsdaRow[];
  const out: FeedRow[] = [];
  for (const r of rows) {
    const as_of = r.day?.slice(0, 10);
    if (!as_of || !/^\d{4}-\d{2}-\d{2}$/.test(as_of)) continue;
    const push = (grade: FeedRow["grade"], v?: string) => {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) out.push({ as_of, grade, price: n });
    };
    push("VLSFO", r.vlsfo_fuel_oil_imo_2020_grade_0_5);
    push("HSFO", r.intermdiate_fuel_oil_380cst);
    push("MGO", r.marine_gas_oil);
  }
  if (out.length === 0) throw new Error("USDA returned no rows");
  return out;
}
