import { cacheLife } from "next/cache";

// Shipping news headlines from public RSS feeds. Only the headline, source,
// date and link are shown; readers go to the publisher for the article.

export type NewsItem = { title: string; link: string; source: string; published: string | null };
export type NewsData = { items: NewsItem[]; sources: { name: string; ok: boolean; count: number }[] };

const FEEDS: { name: string; url: string }[] = [
  { name: "gCaptain", url: "https://gcaptain.com/feed/" },
  { name: "Splash247", url: "https://splash247.com/feed/" },
  { name: "Hellenic Shipping News", url: "https://www.hellenicshippingnews.com/feed/" },
  { name: "Safety4Sea", url: "https://safety4sea.com/feed/" },
  { name: "Offshore Energy", url: "https://www.offshore-energy.biz/feed/" },
  { name: "The Maritime Executive", url: "https://maritime-executive.com/articles.rss" },
];

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…",
};

function decode(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .replace(/\s+/g, " ")
    .trim();
}

function field(block: string, name: string): string | null {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  return m ? decode(m[1]) : null;
}

function parseFeed(xml: string, source: string): NewsItem[] {
  const items: NewsItem[] = [];
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
  for (const block of blocks.slice(0, 15)) {
    const title = field(block, "title");
    let link = field(block, "link");
    if (!link) link = block.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? null;
    if (!title || !link || !/^https?:\/\//i.test(link)) continue;
    const date = field(block, "pubDate") ?? field(block, "published") ?? field(block, "updated") ?? field(block, "dc:date");
    const time = date ? Date.parse(date) : NaN;
    items.push({ title, link, source, published: Number.isNaN(time) ? null : new Date(time).toISOString() });
  }
  return items;
}

export async function getNews(): Promise<NewsData> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1200, expire: 86400 });
  const results = await Promise.all(
    FEEDS.map(async (f) => {
      try {
        const res = await fetch(f.url, {
          signal: AbortSignal.timeout(8000),
          headers: { "user-agent": "GBD-Member-Portal/1.0 (+https://gbd-portal.vercel.app)", accept: "application/rss+xml, application/xml, text/xml" },
        });
        if (!res.ok) throw new Error(String(res.status));
        return { name: f.name, items: parseFeed(await res.text(), f.name) };
      } catch {
        return { name: f.name, items: null };
      }
    }),
  );

  if (results.every((r) => r.items === null)) throw new Error("No news source reachable"); // not cached

  const seen = new Set<string>();
  const items = results
    .flatMap((r) => r.items ?? [])
    .filter((i) => {
      const key = i.title.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => (b.published ?? "").localeCompare(a.published ?? ""))
    .slice(0, 60);

  return {
    items,
    sources: results.map((r) => ({ name: r.name, ok: r.items !== null, count: r.items?.length ?? 0 })),
  };
}
