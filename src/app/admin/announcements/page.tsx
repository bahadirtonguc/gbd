"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { Field, Message, inputClass, primaryButton } from "@/components/form";
import { Card, Muted } from "@/components/dashboard/card";
import type { Announcement } from "@/components/dashboard/board";

export default function AdminAnnouncementsPage() {
  return <Gate need="admin">{() => <Editor />}</Gate>;
}

function load() {
  return createClient()
    .from("announcements")
    .select("id, title, body, link_url, pinned, published_at")
    .order("pinned", { ascending: false })
    .order("published_at", { ascending: false })
    .limit(100);
}

function Editor() {
  const [items, setItems] = useState<Announcement[] | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");
  const [pinned, setPinned] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const refresh = useCallback(() => load().then(({ data }) => setItems((data as Announcement[]) ?? [])), []);
  useEffect(() => {
    load().then(({ data }) => setItems((data as Announcement[]) ?? []));
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (link && !/^https?:\/\//i.test(link)) return setMsg({ kind: "error", text: "The link must start with https://" });
    const { error } = await createClient()
      .from("announcements")
      .insert({ title: title.trim(), body: body.trim() || null, link_url: link.trim() || null, pinned });
    if (error) return setMsg({ kind: "error", text: error.message });
    setTitle("");
    setBody("");
    setLink("");
    setPinned(false);
    setMsg({ kind: "ok", text: "Published. Members see it on their dashboard." });
    refresh();
  }

  async function togglePin(a: Announcement) {
    await createClient().from("announcements").update({ pinned: !a.pinned }).eq("id", a.id);
    refresh();
  }

  async function remove(a: Announcement) {
    if (!confirm(`Delete "${a.title}"?`)) return;
    await createClient().from("announcements").delete().eq("id", a.id);
    refresh();
  }

  return (
    <main className="mx-auto grid w-full max-w-7xl gap-6 px-6 py-8 lg:grid-cols-2">
      <Card title="New announcement">
        <form onSubmit={add} className="space-y-4">
          <Field label="Title">
            <input required value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Text">
            <textarea rows={6} value={body} onChange={(e) => setBody(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Link (optional)">
            <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" className={inputClass} />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
            Pin to the top
          </label>
          {msg && <Message kind={msg.kind}>{msg.text}</Message>}
          <button type="submit" className={primaryButton}>
            Publish
          </button>
        </form>
      </Card>

      <Card title="Published">
        {!items ? (
          <Muted>Loading...</Muted>
        ) : items.length === 0 ? (
          <Muted>Nothing published yet.</Muted>
        ) : (
          <ul className="divide-y divide-gbd-line/70">
            {items.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-gbd-navy">
                    {a.pinned && <span className="mr-2 rounded bg-gbd-gold px-1.5 text-[10px] font-bold uppercase">Pinned</span>}
                    {a.title}
                  </p>
                  <p className="text-xs text-gbd-grey">{new Date(a.published_at).toLocaleString("en-GB")}</p>
                </div>
                <div className="flex shrink-0 gap-3 text-xs font-semibold">
                  <button onClick={() => togglePin(a)} className="text-gbd-blue hover:underline">
                    {a.pinned ? "Unpin" : "Pin"}
                  </button>
                  <button onClick={() => remove(a)} className="text-red-600 hover:underline">
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </main>
  );
}
