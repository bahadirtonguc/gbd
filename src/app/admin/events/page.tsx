"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { Field, Message, inputClass, primaryButton } from "@/components/form";
import { Card, Muted } from "@/components/dashboard/card";
import type { GbdEvent } from "@/components/dashboard/board";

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

// <input type="datetime-local"> gives local time without a zone; GBD works in Istanbul time.
function istanbulToIso(local: string): string {
  return new Date(`${local}:00+03:00`).toISOString();
}

function Editor() {
  const [items, setItems] = useState<GbdEvent[] | null>(null);
  const [form, setForm] = useState({ title: "", starts: "", ends: "", location: "", description: "", link: "" });
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const refresh = useCallback(() => load().then(({ data }) => setItems((data as GbdEvent[]) ?? [])), []);
  useEffect(() => {
    load().then(({ data }) => setItems((data as GbdEvent[]) ?? []));
  }, []);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (form.link && !/^https?:\/\//i.test(form.link)) return setMsg({ kind: "error", text: "The link must start with https://" });
    const { error } = await createClient()
      .from("events")
      .insert({
        title: form.title.trim(),
        starts_at: istanbulToIso(form.starts),
        ends_at: form.ends ? istanbulToIso(form.ends) : null,
        location: form.location.trim() || null,
        description: form.description.trim() || null,
        link_url: form.link.trim() || null,
      });
    if (error) return setMsg({ kind: "error", text: error.message });
    setForm({ title: "", starts: "", ends: "", location: "", description: "", link: "" });
    setMsg({ kind: "ok", text: "Event added." });
    refresh();
  }

  async function remove(ev: GbdEvent) {
    if (!confirm(`Delete "${ev.title}"?`)) return;
    await createClient().from("events").delete().eq("id", ev.id);
    refresh();
  }

  const now = new Date().toISOString();

  return (
    <main className="mx-auto grid w-full max-w-7xl gap-6 px-6 py-8 lg:grid-cols-2">
      <Card title="New event" action="Times are Istanbul time">
        <form onSubmit={add} className="space-y-4">
          <Field label="Title">
            <input required value={form.title} onChange={set("title")} className={inputClass} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Starts">
              <input required type="datetime-local" value={form.starts} onChange={set("starts")} className={inputClass} />
            </Field>
            <Field label="Ends (optional)">
              <input type="datetime-local" value={form.ends} onChange={set("ends")} className={inputClass} />
            </Field>
          </div>
          <Field label="Location">
            <input value={form.location} onChange={set("location")} className={inputClass} />
          </Field>
          <Field label="Description">
            <textarea rows={4} value={form.description} onChange={set("description")} className={inputClass} />
          </Field>
          <Field label="Link (optional)">
            <input value={form.link} onChange={set("link")} placeholder="https://" className={inputClass} />
          </Field>
          {msg && <Message kind={msg.kind}>{msg.text}</Message>}
          <button type="submit" className={primaryButton}>
            Add event
          </button>
        </form>
      </Card>

      <Card title="Events">
        {!items ? (
          <Muted>Loading...</Muted>
        ) : items.length === 0 ? (
          <Muted>No events yet.</Muted>
        ) : (
          <ul className="divide-y divide-gbd-line/70">
            {items.map((ev) => (
              <li key={ev.id} className={`flex items-start justify-between gap-3 py-3 ${ev.starts_at < now ? "opacity-60" : ""}`}>
                <div>
                  <p className="font-semibold text-gbd-navy">{ev.title}</p>
                  <p className="text-xs text-gbd-grey">
                    {new Date(ev.starts_at).toLocaleString("en-GB", { timeZone: "Europe/Istanbul", dateStyle: "medium", timeStyle: "short" })}
                    {ev.location && ` · ${ev.location}`}
                  </p>
                </div>
                <button onClick={() => remove(ev)} className="shrink-0 text-xs font-semibold text-red-600 hover:underline">
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </main>
  );
}
