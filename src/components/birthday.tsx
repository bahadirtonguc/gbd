"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/avatar";
import { PHOTO_BUCKET, useSignedUrls } from "@/lib/storage";
import { Card } from "@/components/dashboard/card";

type Row = { member_id: string; first_name: string; last_name: string; photo_path: string | null; company_name: string | null; is_me: boolean };

export function useBirthdays() {
  const [rows, setRows] = useState<Row[]>([]);
  useEffect(() => {
    createClient()
      .rpc("birthdays_today")
      .then(({ data }) => setRows((data as Row[]) ?? []));
  }, []);
  return rows;
}

// Shown to the member on their own birthday.
export function BirthdayGreeting({ rows }: { rows: Row[] }) {
  const me = rows.find((r) => r.is_me);
  if (!me) return null;
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-gbd-navy to-gbd-blue px-6 py-6 text-white shadow">
      <div className="pointer-events-none absolute -right-4 -top-6 select-none text-8xl opacity-20" aria-hidden>
        &#127881;
      </div>
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-gbd-gold">Doğum gününüz kutlu olsun</p>
      <p className="mt-1 text-2xl font-extrabold">
        İyi ki doğdunuz, <span lang="en">{me.first_name}</span>! &#127874;
      </p>
      <p className="mt-1 text-white/85">
        Gemi Brokerleri Derneği olarak doğum gününüzü kutlar, sağlıklı, mutlu ve rüzgârı bol bir yıl dileriz.
      </p>
      <p className="mt-2 text-sm text-gbd-gold">GBD Yönetim Kurulu</p>
    </div>
  );
}

// Other members celebrating today (only those who chose to share).
export function BirthdaysCard({ rows }: { rows: Row[] }) {
  const others = rows.filter((r) => !r.is_me);
  const photos = useSignedUrls(PHOTO_BUCKET, others.map((r) => r.photo_path));
  if (others.length === 0) return null;
  return (
    <Card title="Bugün doğanlar">
      <ul className="space-y-3">
        {others.map((r) => (
          <li key={r.member_id} className="flex items-center gap-3">
            <Avatar url={r.photo_path ? photos[r.photo_path] ?? null : null} first={r.first_name} last={r.last_name} size={40} />
            <div className="min-w-0 text-sm">
              <a href={`/portal/members/${r.member_id}`} className="font-semibold text-gbd-navy hover:underline">
                {r.first_name} {r.last_name}
              </a>
              {r.company_name && <p className="text-xs text-gbd-grey">{r.company_name}</p>}
            </div>
            <span className="ml-auto text-xl" aria-hidden>&#127874;</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
