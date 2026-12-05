// Temporary: checks which public freight-index sources the server can reach.
// Fixed list only; it will be removed once the index feed is built.
import { connection } from "next/server";

const URLS = [
  "https://www.hellenicshippingnews.com/category/report-analysis/weekly-container-reports-index/feed/",
  "https://www.hellenicshippingnews.com/?s=new+contex&feed=rss2",
  "https://www.hellenicshippingnews.com/?s=toepfer&feed=rss2",
  "https://www.hellenicshippingnews.com/?s=harpex&feed=rss2",
  "https://www.hellenicshippingnews.com/?s=world+container+index&feed=rss2",
  "https://www.hellenicshippingnews.com/?s=SCFI&feed=rss2",
  "https://www.hellenicshippingnews.com/?s=baltic+dry+index&feed=rss2",
  "https://www.hellenicshippingnews.com/?s=BDTI&feed=rss2",
  "https://www.drewry.co.uk/supply-chain-advisors/supply-chain-expertise/world-container-index-assessed-by-drewry",
  "https://www.vhbs.de/",
  "https://www.harperpetersen.com/harpex",
  "https://www.toepfer-transport.de/",
  "https://en.sse.net.cn/indices/scfinew.jsp",
  "https://fbx.freightos.com/",
  "https://tradingeconomics.com/commodity/baltic",
  "https://stooq.com/q/d/l/?s=bdi&i=d",
  "https://www.handybulk.com/baltic-dry-index/",
  "https://www.oilpriceapi.com/live/baltic-dry-index",
  "https://markets.businessinsider.com/commodities/baltic-dry-index",
];

export async function GET() {
  await connection();
  const out = await Promise.all(
    URLS.map(async (u) => {
      try {
        const r = await fetch(u, { signal: AbortSignal.timeout(12000), headers: { "user-agent": "Mozilla/5.0 (GBD portal)" } });
        const t = await r.text();
        return { u, status: r.status, len: t.length, text: t.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 1500) };
      } catch (e) {
        return { u, error: String(e) };
      }
    }),
  );
  return Response.json(out);
}
