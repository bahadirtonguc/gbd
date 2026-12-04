import { searchPorts } from "@/lib/feeds/distance";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q") ?? "";
  return Response.json(searchPorts(q.slice(0, 60)));
}
