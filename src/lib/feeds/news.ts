import { cacheLife } from "next/cache";

// Shipping news headlines from public RSS feeds. Only the headline, source,
// date and link are shown; readers go to the publisher for the article.

export type NewsLang = "tr" | "en";
export type NewsItem = { title: string; link: string; source: string; published: string | null; lang: NewsLang };
export type NewsData = { items: NewsItem[]; sources: { name: string; lang: NewsLang; ok: boolean; count: number }[] };

// Each source lists one or more feed addresses, tried in order.
const FEEDS: { name: string; lang: NewsLang; urls: string[] }[] = [
  { name: "gCaptain", lang: "en", urls: ["https://gcaptain.com/feed/"] },
  { name: "Splash247", lang: "en", urls: ["https://splash247.com/feed/"] },
  { name: "Hellenic Shipping News", lang: "en", urls: ["https://www.hellenicshippingnews.com/feed/"] },
  { name: "Safety4Sea", lang: "en", urls: ["https://safety4sea.com/feed/"] },
  { name: "The Maritime Executive", lang: "en", urls: ["https://maritime-executive.com/articles.rss"] },
  // Turkish maritime press
  { name: "Deniz Haber Ajansı", lang: "tr", urls: ["https://www.denizhaber.com/rss", "https://www.denizhaber.com/rss.xml"] },
  { name: "Denizcilik Dergisi", lang: "tr", urls: ["https://www.denizcilikdergisi.com/rss", "https://www.denizcilikdergisi.com/feed/"] },
  { name: "Deniz Ticaret", lang: "tr", urls: ["https://www.denizticaretgazetesi.org/rss", "https://www.denizticaretgazetesi.org/feed/"] },
  { name: "Ajans Denizcilik", lang: "tr", urls: ["https://www.ajansdenizcilik.com/rss", "https://www.ajansdenizcilik.com/feed/"] },
  { name: "Lojiport", lang: "tr", urls: ["https://www.lojiport.com/rss", "https://www.lojiport.com/feed/"] },
  { name: "Kıyı Haber", lang: "tr", urls: ["https://www.kiyihaber.com/rss", "https://www.kiyihaber.com/feed/"] },
  { name: "Dünya Denizcilik", lang: "tr", urls: ["https://www.dunyadenizcilik.com/rss", "https://www.dunyadenizcilik.com/feed/"] },
  { name: "Maritime Turkey", lang: "tr", urls: ["https://www.maritimeturkey.com/rss", "https://www.maritimeturkey.com/feed/"] },
  {
    name: "Google Haberler",
    lang: "tr",
    urls: ["https://news.google.com/rss/search?q=denizcilik+OR+liman+OR+armat%C3%B6r+OR+navlun&hl=tr&gl=TR&ceid=TR:tr"],
  },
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

function parseFeed(xml: string, source: string, lang: NewsLang): NewsItem[] {
  const items: NewsItem[] = [];
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
  for (const block of blocks.slice(0, 15)) {
    let title = field(block, "title");
    let src = source;
    // Google News titles end in " - Publisher".
    const pub = source === "Google Haberler" ? (field(block, "source") ?? title?.match(/ - ([^-]+)$/)?.[1]?.trim()) : null;
    if (pub && title) {
      src = pub;
      if (title.endsWith(` - ${pub}`)) title = title.slice(0, -(pub.length + 3));
    }
    let link = field(block, "link");
    if (!link) link = block.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? null;
    if (!title || !link || !/^https?:\/\//i.test(link)) continue;
    const date = field(block, "pubDate") ?? field(block, "published") ?? field(block, "updated") ?? field(block, "dc:date");
    const time = date ? Date.parse(date) : NaN;
    items.push({ title, link, source: src, lang, published: Number.isNaN(time) ? null : new Date(time).toISOString() });
  }
  return items;
}

// Some Turkish sites still serve ISO-8859-9 / windows-1254.
async function readText(res: Response): Promise<string> {
  const buf = new Uint8Array(await res.arrayBuffer());
  const head = new TextDecoder("latin1").decode(buf.slice(0, 200));
  const enc = (res.headers.get("content-type")?.match(/charset=([\w-]+)/i)?.[1] ?? head.match(/encoding="([\w-]+)"/i)?.[1] ?? "utf-8").toLowerCase();
  try {
    return new TextDecoder(enc).decode(buf);
  } catch {
    return new TextDecoder("utf-8").decode(buf);
  }
}

export async function getNews(): Promise<NewsData> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1200, expire: 86400 });
  const results = await Promise.all(
    FEEDS.map(async (f) => {
      for (const url of f.urls) {
        try {
          const res = await fetch(url, {
            signal: AbortSignal.timeout(8000),
            headers: { "user-agent": "GBD-Member-Portal/1.0 (+https://gbd-portal.vercel.app)", accept: "application/rss+xml, application/xml, text/xml" },
          });
          if (!res.ok) continue;
          const items = parseFeed(await readText(res), f.name, f.lang);
          if (items.length) return { name: f.name, lang: f.lang, items };
        } catch {
          // try the next address
        }
      }
      return { name: f.name, lang: f.lang, items: null };
    }),
  );

  if (results.every((r) => r.items === null)) throw new Error("No news source reachable"); // not cached

  const seen = new Set<string>();
  const pick = (lang: NewsLang) =>
    results
      .flatMap((r) => r.items ?? [])
      .filter((i) => {
        const key = i.title.toLocaleLowerCase("tr");
        if (i.lang !== lang || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => (b.published ?? "").localeCompare(a.published ?? ""))
      .slice(0, 60);
  const items = [...pick("tr"), ...pick("en")];

  return {
    items,
    sources: results.map((r) => ({ name: r.name, lang: r.lang, ok: r.items !== null, count: r.items?.length ?? 0 })),
  };
}
