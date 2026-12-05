import { connection, type NextRequest } from "next/server";
import { getMapPortWeather, getPortWeather } from "@/lib/feeds/weather";

// ?set=map gives the weather at every port on the Turkish ports map.
export async function GET(req: NextRequest) {
  await connection();
  try {
    const data = req.nextUrl.searchParams.get("set") === "map" ? await getMapPortWeather() : await getPortWeather();
    return Response.json(data, { headers: { "cache-control": "public, max-age=300" } });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
