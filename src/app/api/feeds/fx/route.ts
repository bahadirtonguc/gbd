import { connection } from "next/server";
import { FX_UNAVAILABLE, getFx } from "@/lib/feeds/fx";

export async function GET() {
  await connection();
  try {
    return Response.json(await getFx(), { headers: { "cache-control": "public, max-age=300" } });
  } catch {
    return Response.json(FX_UNAVAILABLE, { headers: { "cache-control": "no-store" } });
  }
}
