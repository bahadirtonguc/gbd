import type { Passage } from "searoute-ts";
import { AVOIDABLE, portDistance } from "@/lib/feeds/distance";

export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const from = (p.get("from") ?? "").toUpperCase();
  const to = (p.get("to") ?? "").toUpperCase();
  if (!/^[A-Z0-9]{5}$/.test(from) || !/^[A-Z0-9]{5}$/.test(to)) {
    return Response.json({ error: "Choose both ports from the list." }, { status: 400 });
  }
  const speed = Number(p.get("speed"));
  const allowed = new Set<string>(AVOIDABLE.map((a) => a.id));
  const avoid = (p.get("avoid") ?? "").split(",").filter((a) => allowed.has(a)) as Passage[];
  try {
    const result = portDistance(from, to, speed > 0 && speed < 60 ? speed : null, avoid);
    return Response.json(result, { headers: { "cache-control": "public, max-age=86400" } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "No route found." }, { status: 422 });
  }
}
