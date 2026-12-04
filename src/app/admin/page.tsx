"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";

export default function AdminPage() {
  return <Gate need="admin">{() => <AdminHome />}</Gate>;
}

function AdminHome() {
  const [counts, setCounts] = useState<Record<string, number | null>>({});

  useEffect(() => {
    const supabase = createClient();
    const count = (q: PromiseLike<{ count: number | null }>) => q.then((r) => r.count);
    Promise.all([
      count(supabase.from("members").select("id", { count: "exact", head: true })),
      count(supabase.from("members").select("id", { count: "exact", head: true }).not("user_id", "is", null)),
      count(supabase.from("members").select("id", { count: "exact", head: true }).eq("is_listed", true)),
      count(supabase.from("companies").select("id", { count: "exact", head: true })),
    ]).then(([members, accounts, listed, companies]) => setCounts({ members, accounts, listed, companies }));
  }, []);

  const stats: [string, string][] = [
    ["members", "Members"],
    ["accounts", "With an account"],
    ["listed", "Shown in directory"],
    ["companies", "Related companies"],
  ];

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 px-6 py-10">
      <h1 className="text-3xl font-light uppercase text-gbd-navy">
        GBD <span className="font-extrabold">admin</span>
      </h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map(([key, label]) => (
          <div key={key} className="rounded-xl border border-gbd-line bg-gbd-mist/40 p-5">
            <div className="text-sm text-gbd-grey">{label}</div>
            <div className="text-3xl font-extrabold text-gbd-navy">{counts[key] ?? "-"}</div>
          </div>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Link href="/admin/import" className="rounded-xl border border-gbd-line p-6 hover:border-gbd-blue">
          <h2 className="text-lg font-bold uppercase tracking-wide text-gbd-navy">Member import</h2>
          <p className="mt-1 text-gbd-grey">Load or update the member list from Excel.</p>
        </Link>
        <Link href="/portal" className="rounded-xl border border-gbd-line p-6 hover:border-gbd-blue">
          <h2 className="text-lg font-bold uppercase tracking-wide text-gbd-navy">Member directory</h2>
          <p className="mt-1 text-gbd-grey">Admins see every member, listed or not, with all contact details.</p>
        </Link>
      </div>
    </main>
  );
}
