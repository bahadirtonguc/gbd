"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { Field, Message, inputClass, primaryButton } from "@/components/form";
import { Card, Muted } from "@/components/dashboard/card";
import type { GbdEvent } from "@/components/dashboard/board";

const EMPTY_FORM = { title: "", date: "", time: "10:00", endDate: "", endTime: "", location: "", description: "", link: "" };

export default function AdminEventsPage() {
  return <Gate need="admin">{() => <Editor />}</Gate>;
}

function load() {
  return createClient()
    .from("events")
    .select("id, title, starts_at, ends_at, location, description, link_url")
    .order("starts_at", { ascending: false })
    .limit(100);
}

// Date and time are entered as Istanbul time (UTC+3, no daylight saving).
function istanbulToIso(date: string, time: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const t = /^\d{1,2}:\d{2}/.test(time) ? time.slice(0, 5).padStart(5, "0") : "00:00";
  const d = new Date(`${date}T${t}:00+03:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function Editor() {
  const [items, setItems] = useState<GbdEvent[] | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const refresh = useCallback(() => load().then(({ data }) => setItems((data as GbdEvent[]) ?? [])), []);
  useEffect(() => {
    load().then(({ data }) => setItems((data as GbdEvent[]) ?? []));
  }, []);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return setMsg({ kind: "error", text: "Başlık girin." });
    const starts = istanbulToIso(form.date, form.time);
    if (!starts) return setMsg({ kind: "error", text: "Etkinlik tarihini girin." });
    const ends = form.endDate || form.endTime ? istanbulToIso(form.endDate || form.date, form.endTime || "23:59") : null;
    if (ends && ends < starts) return setMsg({ kind: "error", text: "Bitiş, başlangıçtan önce." });
    if (form.link && !/^https?:\/\//i.test(form.link)) return setMsg({ kind: "error", text: "Bağlantı https:// ile başlamalı." });
    setMsg(null);
    const { error } = await createClient()
      .from("events")
      .insert({
        title: form.title.trim(),
        starts_at: starts,
        ends_at: ends,
        location: form.location.trim() || null,
        description: form.description.trim() || null,
        link_url: form.link.trim() || null,
      });
    if (error) return setMsg({ kind: "error", text: error.message });
    setForm(EMPTY_FORM);
    setMsg({ kind: "ok", text: "Etkinlik eklendi. Aktif üyeler ana sayfalarında görür." });
    refresh();
  }

  async function remove(ev: GbdEvent) {
    if (!confirm(`"${ev.title}" silinsin mi?`)) return;
    await createClient().from("events").delete().eq("id", ev.id);
    refresh();
  }

  const now = new Date().toISOString();

  return (
    <main data-allow-turkish className="mx-auto grid w-full max-w-7xl gap-6 px-6 py-8 lg:grid-cols-2">
      <Card title="Yeni etkinlik" action="Saatler İstanbul saatidir">
        <form onSubmit={add} noValidate className="space-y-4">
          <Field label="Başlık">
            <input value={form.title} onChange={set("title")} className={inputClass} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tarih">
              <input type="date" value={form.date} onChange={set("date")} className={inputClass} />
            </Field>
            <Field label="Başlangıç saati">
              <input type="time" value={form.time} onChange={set("time")} className={inputClass} />
            </Field>
            <Field label="Bitiş tarihi (isteğe bağlı)">
              <input type="date" value={form.endDate} onChange={set("endDate")} className={inputClass} />
            </Field>
            <Field label="Bitiş saati (isteğe bağlı)">
              <input type="time" value={form.endTime} onChange={set("endTime")} className={inputClass} />
            </Field>
          </div>
          <Field label="Yer">
            <input value={form.location} onChange={set("location")} className={inputClass} />
          </Field>
          <Field label="Açıklama">
            <textarea rows={4} value={form.description} onChange={set("description")} className={inputClass} />
          </Field>
          <Field label="Bağlantı (isteğe bağlı)">
            <input value={form.link} onChange={set("link")} placeholder="https://" className={inputClass} />
          </Field>
          {msg && <Message kind={msg.kind}>{msg.text}</Message>}
          <button type="submit" className={primaryButton}>
            Etkinlik ekle
          </button>
        </form>
      </Card>

      <Card title="Etkinlikler">
        {!items ? (
          <Muted>Yükleniyor...</Muted>
        ) : items.length === 0 ? (
          <Muted>Henüz etkinlik yok.</Muted>
        ) : (
          <ul className="divide-y divide-gbd-line/70">
            {items.map((ev) => (
              <li key={ev.id} className={`flex items-start justify-between gap-3 py-3 ${ev.starts_at < now ? "opacity-60" : ""}`}>
                <div>
                  <p className="font-semibold text-gbd-navy">{ev.title}</p>
                  <p className="text-xs text-gbd-grey">
                    {new Date(ev.starts_at).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", dateStyle: "medium", timeStyle: "short" })}
                    {ev.location && ` · ${ev.location}`}
                  </p>
                </div>
                <button onClick={() => remove(ev)} className="shrink-0 text-xs font-semibold text-red-600 hover:underline">
                  Sil
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </main>
  );
}
