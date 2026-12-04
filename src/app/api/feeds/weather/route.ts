import { connection } from "next/server";
import { getPortWeather } from "@/lib/feeds/weather";

export async function GET() {
  await connection();
  try {
    return Response.json(await getPortWeather(), { headers: { "cache-control": "public, max-age=300" } });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
