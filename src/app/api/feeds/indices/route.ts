import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getIndexFeed } from "@/lib/feeds/indices";

// Index values are for signed-in users only (Baltic data is licensed).
export async function GET() {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return Response.json({ error: "Giriş gerekli" }, { status: 401 });
  try {
    return Response.json(await getIndexFeed(), { headers: { "cache-control": "private, max-age=600" } });
  } catch {
    return Response.json({ points: [], sources: [] }, { headers: { "cache-control": "no-store" } });
  }
}
