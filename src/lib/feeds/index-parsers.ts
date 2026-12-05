// Parsers for the public pages that publish freight index values. Each takes
// the page text and returns dated values; they never throw on odd input.

export type IndexPoint = { code: string; as_of: string; value: number };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function iso(y: number, m: number, d: number): string | null {
  if (!(y > 2000 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function month(name: string): number {
  return MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;
}

// "3,229" or "3.229" (thousands) to 3229.
function int(s: string): number {
  return Number(s.replace(/[,.](?=\d{3}\b)/g, ""));
}

export function htmlText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#036;|&dollar;/g, "$")
    .replace(/\s+/g, " ");
}

function valid(p: IndexPoint): boolean {
  return Number.isFinite(p.value) && p.value > 0;
}

// HandyBulk daily Baltic dry report: "3-December-2026 The Baltic Dry Index
// (BDI) increased by 89 points to reach 3,229 points. ... capesize bulk
// carriers increased by $1,811 to $46,756."
export function parseHandybulk(html: string): IndexPoint[] {
  const text = htmlText(html);
  const out: IndexPoint[] = [];
  const re = /(\d{1,2})-([A-Za-z]+)-(\d{4})/g;
  const marks = [...text.matchAll(re)];
  marks.forEach((m, i) => {
    const as_of = iso(Number(m[3]), month(m[2]), Number(m[1]));
    if (!as_of) return;
    const block = text.slice(m.index, marks[i + 1]?.index ?? m.index + 1500);
    for (const code of ["BDI", "BCI", "BPI", "BSI", "BHSI"]) {
      const v = block.match(new RegExp(`\\(${code}\\)[^.]*?(?:to|at)(?: reach)? ([\\d,]+) points`));
      if (v) out.push({ code, as_of, value: int(v[1]) });
    }
    for (const [code, size] of [["C5TC", "capesize"], ["P5TC", "panamax"], ["S10TC", "supramax"], ["HS7TC", "handysize"]]) {
      const v = block.match(new RegExp(`${size} bulk carriers[^.]*?(?:to|at) \\$([\\d,]+)`, "i"));
      if (v) out.push({ code, as_of, value: int(v[1]) });
    }
  });
  return out.filter(valid);
}

// Hellenic Shipping News headlines: "Baltic Dry Index climbs to 3298 up 69
// points", published on the evening of the index date (London).
export function parseHsnBdi(xml: string): IndexPoint[] {
  const out: IndexPoint[] = [];
  for (const item of xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? []) {
    const title = item.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "";
    const v = title.match(/^Baltic Dry Index (?:climbs|rises|falls|drops|eases|gains|slips|is unchanged|unchanged)\w* (?:to|at) ([\d,]+)/i);
    const d = new Date(item.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1] ?? "");
    if (!v || Number.isNaN(d.getTime())) continue;
    out.push({ code: "BDI", as_of: d.toISOString().slice(0, 10), value: int(v[1]) });
  }
  return out.filter(valid);
}

// VHBS (Hamburg) table: "03.12.2026 18.532 39.027 40.782 43.593 47.670 60.335
// 1701 ..." where the seventh number is the New ConTex.
export function parseContex(html: string): IndexPoint[] {
  const text = htmlText(html);
  const out: IndexPoint[] = [];
  for (const m of text.matchAll(/(\d{2})\.(\d{2})\.(\d{4})((?: [\d.]+){7})/g)) {
    const as_of = iso(Number(m[3]), Number(m[2]), Number(m[1]));
    const nums = m[4].trim().split(" ");
    if (as_of) out.push({ code: "CONTEX", as_of, value: int(nums[6]) });
  }
  return out.filter((p) => valid(p) && p.value < 10000);
}

// Harper Petersen: "04-Dec-2026 2,589 10,500 ..." where the first number is
// the HARPEX.
export function parseHarpex(html: string): IndexPoint[] {
  const text = htmlText(html);
  const start = text.indexOf("Vessel Size in TEU");
  const out: IndexPoint[] = [];
  if (start < 0) return out;
  for (const m of text.slice(start, start + 3000).matchAll(/(\d{2})-([A-Za-z]{3})-(\d{4}) ([\d,]+)/g)) {
    const as_of = iso(Number(m[3]), month(m[2]), Number(m[1]));
    if (as_of) out.push({ code: "HARPEX", as_of, value: int(m[4]) });
  }
  return out.filter(valid);
}

// Drewry: "Our detailed assessment for Thursday, 03 Dec 2026 The Drewry World
// Container Index (WCI) ... rose 7% to $4,308 per 40ft container". The week
// before is worked out from the percentage change.
export function parseWci(html: string): IndexPoint[] {
  const text = htmlText(html);
  const m = text.match(/assessment for \w+,? (\d{1,2}) ([A-Za-z]{3})\w* (\d{4})(.{0,400}?)\$([\d,]+) per 40ft/);
  if (!m) return [];
  const as_of = iso(Number(m[3]), month(m[2]), Number(m[1]));
  if (!as_of) return [];
  const value = int(m[5]);
  const out: IndexPoint[] = [{ code: "WCI", as_of, value }];
  const ch = m[4].match(/(rose|increased|climbed|jumped|gained|fell|decreased|dropped|declined|slipped|eased) (?:by )?(\d+(?:\.\d+)?)%/i);
  const prevDate = new Date(`${as_of}T00:00:00Z`);
  prevDate.setUTCDate(prevDate.getUTCDate() - 7);
  if (ch) {
    const sign = /rose|increased|climbed|jumped|gained/i.test(ch[1]) ? 1 : -1;
    out.push({ code: "WCI", as_of: prevDate.toISOString().slice(0, 10), value: Math.round(value / (1 + (sign * Number(ch[2])) / 100)) });
  } else if (/stable|unchanged/i.test(m[4])) {
    out.push({ code: "WCI", as_of: prevDate.toISOString().slice(0, 10), value });
  }
  return out.filter(valid);
}

// Shanghai Shipping Exchange JSON (SCFI, CCFI): composite line with this
// week's and last week's values.
export function parseSse(json: unknown, code: "SCFI" | "CCFI"): IndexPoint[] {
  const data = (json as { data?: { currentDate?: string; lastDate?: string; lineDataList?: unknown[] } })?.data;
  const line = data?.lineDataList?.find((l) => (l as { dataItemTypeName?: string }).dataItemTypeName === `${code}_T`) as
    | { currentContent?: number; lastContent?: number }
    | undefined;
  const out: IndexPoint[] = [];
  if (line && data?.currentDate) out.push({ code, as_of: data.currentDate, value: Number(line.currentContent) });
  if (line && data?.lastDate) out.push({ code, as_of: data.lastDate, value: Number(line.lastContent) });
  return out.filter((p) => valid(p) && /^\d{4}-\d{2}-\d{2}$/.test(p.as_of));
}
