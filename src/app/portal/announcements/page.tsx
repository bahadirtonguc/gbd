"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { Card, Muted } from "@/components/dashboard/card";
import { ANNOUNCEMENT_COLUMNS, AnnouncementItem, type Announcement } from "@/components/dashboard/board";

export default function AnnouncementsPage() {
  return <Gate need="member">{() => <List />}</Gate>;
}

function List() {
  const [items, setItems] = useState<Announcement[] | null>(null);
  useEffect(() => {
    createClient()
      .from("announcements")
      .select(ANNOUNCEMENT_COLUMNS)
      .order("pinned", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(200)
      .then(({ data }) => setItems((data as Announcement[]) ?? []));
  }, []);

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 sm:px-6 py-8">
      <h1 className="text-3xl font-light uppercase text-gbd-navy">
        GBD <span className="font-extrabold">duyuruları</span>
      </h1>
      <Card title="Tüm duyurular" action={items ? `${items.length}` : undefined}>
        {!items ? (
          <Muted>Yükleniyor...</Muted>
        ) : items.length === 0 ? (
          <Muted>Henüz duyuru yok.</Muted>
        ) : (
          <ul className="space-y-5 divide-y divide-gbd-line/70 [&>li]:pt-4">
            {items.map((a, i) => (
              <AnnouncementItem key={a.id} a={a} defaultOpen={i === 0} />
            ))}
          </ul>
        )}
      </Card>
    </main>
  );
}
