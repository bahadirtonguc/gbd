import { connection } from "next/server";
import { getGlobalBunkers } from "@/lib/feeds/bunkers";

export async function GET() {
  await connection();
  try {
    return Response.json(await getGlobalBunkers(), { headers: { "cache-control": "public, max-age=3600" } });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
