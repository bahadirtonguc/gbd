"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, Muted } from "./card";
import { fmtDate } from "./format";

export type Announcement = {
  id: string;
  title: string;
  body: string | null;
  link_url: string | null;
  pinned: boolean;
  published_at: string;
};

export type GbdEvent = {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string | null;
  location: string | null;
  description: string | null;
  link_url: string | null;
};

function SafeLink({ href, children }: { href: string | null; children: React.ReactNode }) {
  if (!href || !/^https?:\/\//i.test(href)) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-gbd-blue hover:underline">
      {children}
    </a>
  );
}

export function Announcements({ limit = 5 }: { limit?: number }) {
  const [items, setItems] = useState<Announcement[] | null>(null);
  useEffect(() => {
    createClient()
      .from("announcements")
      .select("id, title, body, link_url, pinned, published_at")
      .order("pinned", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(limit)
      .then(({ data }) => setItems((data as Announcement[]) ?? []));
  }, [limit]);

  return (
    <Card title="GBD announcements">
      {!items ? (
        <Muted>Loading...</Muted>
      ) : items.length === 0 ? (
        <Muted>No announcements yet.</Muted>
      ) : (
        <ul className="space-y-4">
          {items.map((a) => (
            <li key={a.id} className={a.pinned ? "rounded-lg border-l-4 border-gbd-gold bg-gbd-mist/60 p-3" : ""}>
              <p className="text-xs uppercase tracking-wide text-gbd-grey">
                {a.pinned && <span className="mr-2 font-bold text-gbd-navy">Pinned</span>}
                {fmtDate(a.published_at)}
              </p>
              <h3 className="font-bold text-gbd-navy">{a.title}</h3>
              {a.body && <p className="mt-1 whitespace-pre-line text-sm">{a.body}</p>}
              <SafeLink href={a.link_url}>Read more</SafeLink>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function UpcomingEvents({ limit = 5 }: { limit?: number }) {
  const [items, setItems] = useState<GbdEvent[] | null>(null);
  useEffect(() => {
    const since = new Date(Date.now() - 12 * 3600 * 1000).toISOString();
    createClient()
      .from("events")
      .select("id, title, starts_at, ends_at, location, description, link_url")
      .gte("starts_at", since)
      .order("starts_at")
      .limit(limit)
      .then(({ data }) => setItems((data as GbdEvent[]) ?? []));
  }, [limit]);

  return (
    <Card title="Upcoming events">
      {!items ? (
        <Muted>Loading...</Muted>
      ) : items.length === 0 ? (
        <Muted>No upcoming events.</Muted>
      ) : (
        <ul className="space-y-4">
          {items.map((e) => {
            const d = new Date(e.starts_at);
            return (
              <li key={e.id} className="flex gap-4">
                <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-gbd-navy text-white">
                  <span className="text-lg font-extrabold leading-none">
                    {d.toLocaleDateString("en-GB", { day: "numeric", timeZone: "Europe/Istanbul" })}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-gbd-gold">
                    {d.toLocaleDateString("en-GB", { month: "short", timeZone: "Europe/Istanbul" })}
                  </span>
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-gbd-navy">{e.title}</h3>
                  <p className="text-xs text-gbd-grey">
                    {d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" })}
                    {e.location && <> &middot; {e.location}</>}
                  </p>
                  {e.description && <p className="mt-1 text-sm">{e.description}</p>}
                  <SafeLink href={e.link_url}>Details</SafeLink>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

