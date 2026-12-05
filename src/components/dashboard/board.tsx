"use client";

import { trError } from "@/lib/errors";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, Muted } from "./card";
import { fmtDate } from "./format";
import { openPrivateFile } from "@/lib/storage";

export const ANNOUNCEMENT_BUCKET = "announcement-files";

export type Attachment = { path: string; name: string; size: number; type: string };

export type Announcement = {
  id: string;
  title: string;
  body: string | null;
  link_url: string | null;
  pinned: boolean;
  published_at: string;
  attachments: Attachment[];
};

export const ANNOUNCEMENT_COLUMNS = "id, title, body, link_url, pinned, published_at, attachments";

export function fmtSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function AttachmentList({ files }: { files: Attachment[] }) {
  const [error, setError] = useState<string | null>(null);
  if (!files?.length) return null;
  return (
    <div className="mt-2 space-y-1">
      {files.map((f) => (
        <button
          key={f.path}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openPrivateFile(ANNOUNCEMENT_BUCKET, f.path).catch((err) => setError(err.message ?? String(err)));
          }}
          className="flex w-full items-center gap-2 rounded-md border border-gbd-line bg-white px-3 py-1.5 text-left text-sm hover:border-gbd-blue"
        >
          <span className="rounded bg-gbd-navy px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
            {(f.name.split(".").pop() ?? "file").slice(0, 4)}
          </span>
          <span className="min-w-0 flex-1 truncate font-semibold text-gbd-navy">{f.name}</span>
          <span className="shrink-0 text-xs text-gbd-grey">{fmtSize(f.size)}</span>
        </button>
      ))}
      {error && <p className="text-xs text-red-600">{trError(error)}</p>}
    </div>
  );
}

// One announcement: click the title to open the full text and attachments.
export function AnnouncementItem({ a, defaultOpen = false }: { a: Announcement; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const files = a.attachments ?? [];
  return (
    <li className={a.pinned ? "rounded-lg border-l-4 border-gbd-gold bg-gbd-mist/60 p-3" : ""}>
      <button type="button" onClick={() => setOpen((o) => !o)} className="block w-full text-left" aria-expanded={open}>
        <p className="text-xs uppercase tracking-wide text-gbd-grey">
          {a.pinned && <span className="mr-2 font-bold text-gbd-navy">Sabitlendi</span>}
          {fmtDate(a.published_at)}
          {files.length > 0 && <span className="ml-2 normal-case">· {files.length} ek</span>}
        </p>
        <h3 className="flex items-start justify-between gap-2 font-bold text-gbd-navy hover:text-gbd-blue">
          <span>{a.title}</span>
          <span className="shrink-0 text-gbd-grey">{open ? "−" : "+"}</span>
        </h3>
        {a.body && <p className={`mt-1 whitespace-pre-line text-sm ${open ? "" : "line-clamp-2"}`}>{a.body}</p>}
      </button>
      {open && (
        <>
          <AttachmentList files={files} />
          <SafeLink href={a.link_url}>Devamını oku</SafeLink>
        </>
      )}
    </li>
  );
}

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
      .select(ANNOUNCEMENT_COLUMNS)
      .order("pinned", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(limit)
      .then(({ data }) => setItems((data as Announcement[]) ?? []));
  }, [limit]);

  return (
    <Card title="GBD duyuruları" action={<a href="/portal/announcements" className="text-gbd-blue hover:underline">Tümü</a>}>
      {!items ? (
        <Muted>Yükleniyor...</Muted>
      ) : items.length === 0 ? (
        <Muted>Henüz duyuru yok.</Muted>
      ) : (
        <ul className="space-y-4">
          {items.map((a) => (
            <AnnouncementItem key={a.id} a={a} />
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
    <Card title="Yaklaşan etkinlikler">
      {!items ? (
        <Muted>Yükleniyor...</Muted>
      ) : items.length === 0 ? (
        <Muted>Yaklaşan etkinlik yok.</Muted>
      ) : (
        <ul className="space-y-4">
          {items.map((e) => {
            const d = new Date(e.starts_at);
            return (
              <li key={e.id} className="flex gap-4">
                <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-gbd-navy text-white">
                  <span className="text-lg font-extrabold leading-none">
                    {d.toLocaleDateString("tr-TR", { day: "numeric", timeZone: "Europe/Istanbul" })}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-gbd-gold">
                    {d.toLocaleDateString("tr-TR", { month: "short", timeZone: "Europe/Istanbul" })}
                  </span>
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-gbd-navy">{e.title}</h3>
                  <p className="text-xs text-gbd-grey">
                    {d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" })}
                    {e.location && <> &middot; {e.location}</>}
                  </p>
                  {e.description && <p className="mt-1 text-sm">{e.description}</p>}
                  <SafeLink href={e.link_url}>Ayrıntılar</SafeLink>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

