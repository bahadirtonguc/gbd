import { connection } from "next/server";
import { getNews } from "@/lib/feeds/news";

export async function GET() {
  await connection();
  try {
    return Response.json(await getNews(), { headers: { "cache-control": "public, max-age=300" } });
  } catch {
    return Response.json({ items: [], sources: [] }, { headers: { "cache-control": "no-store" } });
  }
}
