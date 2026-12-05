"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { Field, Message, inputClass, primaryButton, secondaryButton } from "@/components/form";
import { Card, Muted } from "@/components/dashboard/card";
import {
  ANNOUNCEMENT_BUCKET,
  ANNOUNCEMENT_COLUMNS,
  AttachmentList,
  fmtSize,
  type Announcement,
  type Attachment,
} from "@/components/dashboard/board";

const MAX_MB = 20;

export default function AdminAnnouncementsPage() {
  return <Gate need="admin">{() => <Editor />}</Gate>;
}

function load() {
  return createClient()
    .from("announcements")
    .select(ANNOUNCEMENT_COLUMNS)
    .order("pinned", { ascending: false })
    .order("published_at", { ascending: false })
    .limit(200);
}

// Storage keys must be plain: keep letters, digits, dot, dash and underscore.
function safeName(name: string) {
  const folded = name
    .replace(/[İIı]/g, "i")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[şŞ]/g, "s")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-+/g, "-");
  return folded.slice(-120) || "file";
}

type Draft = { id: string | null; title: string; body: string; link: string; pinned: boolean; kept: Attachment[] };
const EMPTY: Draft = { id: null, title: "", body: "", link: "", pinned: false, kept: [] };

function Editor() {
  const [items, setItems] = useState<Announcement[] | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(() => load().then(({ data }) => setItems((data as Announcement[]) ?? [])), []);
  useEffect(() => {
    load().then(({ data }) => setItems((data as Announcement[]) ?? []));
  }, []);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const files = [...list];
    const big = files.find((f) => f.size > MAX_MB * 1024 * 1024);
    if (big) return setMsg({ kind: "error", text: `${big.name} ${MAX_MB} MB’tan büyük.` });
    setNewFiles((cur) => [...cur, ...files]);
    if (fileInput.current) fileInput.current.value = "";
  }

  function reset() {
    setDraft(EMPTY);
    setNewFiles([]);
  }

  function edit(a: Announcement) {
    setDraft({ id: a.id, title: a.title, body: a.body ?? "", link: a.link_url ?? "", pinned: a.pinned, kept: a.attachments ?? [] });
    setNewFiles([]);
    setMsg(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (draft.link && !/^https?:\/\//i.test(draft.link)) return setMsg({ kind: "error", text: "Bağlantı https:// ile başlamalı." });
    setBusy(true);
    setMsg(null);
    const supabase = createClient();
    const fields = { title: draft.title.trim(), body: draft.body.trim() || null, link_url: draft.link.trim() || null, pinned: draft.pinned };

    // 1. Create or update the announcement.
    let id = draft.id;
    if (id) {
      const { error } = await supabase.from("announcements").update(fields).eq("id", id);
      if (error) return fail(error.message);
    } else {
      const { data, error } = await supabase.from("announcements").insert(fields).select("id").single();
      if (error || !data) return fail(error?.message ?? "Kaydedilemedi");
      id = data.id as string;
    }

    // 2. Upload new files under the announcement's folder.
    const uploaded: Attachment[] = [];
    for (const f of newFiles) {
      const path = `${id}/${crypto.randomUUID().slice(0, 8)}-${safeName(f.name)}`;
      const { error } = await supabase.storage
        .from(ANNOUNCEMENT_BUCKET)
        .upload(path, f, { contentType: f.type || "application/octet-stream" });
      if (error) return fail(`${f.name}: ${error.message}`);
      uploaded.push({ path, name: f.name, size: f.size, type: f.type });
    }

    // 3. Save the attachment list and remove files that were taken off.
    const before = items?.find((a) => a.id === id)?.attachments ?? [];
    const removed = before.filter((b) => !draft.kept.some((k) => k.path === b.path)).map((b) => b.path);
    const { error } = await supabase.from("announcements").update({ attachments: [...draft.kept, ...uploaded] }).eq("id", id);
    if (error) return fail(error.message);
    if (removed.length) await supabase.storage.from(ANNOUNCEMENT_BUCKET).remove(removed);

    setBusy(false);
    setMsg({ kind: "ok", text: draft.id ? "Duyuru güncellendi." : "Yayınlandı. Üyeler ana sayfalarında görür." });
    setOpenId(id);
    reset();
    refresh();
  }

  function fail(text: string) {
    setBusy(false);
    setMsg({ kind: "error", text });
  }

  async function togglePin(a: Announcement) {
    await createClient().from("announcements").update({ pinned: !a.pinned }).eq("id", a.id);
    refresh();
  }

  async function remove(a: Announcement) {
    if (!confirm(`"${a.title}" ve ekleri silinsin mi?`)) return;
    const supabase = createClient();
    const { error } = await supabase.from("announcements").delete().eq("id", a.id);
    if (error) return setMsg({ kind: "error", text: error.message });
    const paths = (a.attachments ?? []).map((f) => f.path);
    if (paths.length) await supabase.storage.from(ANNOUNCEMENT_BUCKET).remove(paths);
    if (draft.id === a.id) reset();
    refresh();
  }

  return (
    <main data-allow-turkish className="mx-auto grid w-full max-w-7xl items-start gap-6 px-6 py-8 lg:grid-cols-2">
      <Card title={draft.id ? "Duyuruyu düzenle" : "Yeni duyuru"}>
        <form onSubmit={save} className="space-y-4">
          <Field label="Başlık">
            <input required value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Metin">
            <textarea rows={8} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Bağlantı (isteğe bağlı)">
            <input value={draft.link} onChange={(e) => setDraft({ ...draft, link: e.target.value })} placeholder="https://" className={inputClass} />
          </Field>

          <div>
            <span className="text-sm font-medium text-gbd-grey">Ekler</span>
            <ul className="mt-1 space-y-1">
              {draft.kept.map((f) => (
                <li key={f.path} className="flex items-center justify-between gap-2 rounded-md border border-gbd-line px-3 py-1.5 text-sm">
                  <span className="truncate">{f.name}</span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="text-xs text-gbd-grey">{fmtSize(f.size)}</span>
                    <button type="button" onClick={() => setDraft({ ...draft, kept: draft.kept.filter((k) => k.path !== f.path) })} className="text-xs font-semibold text-red-600 hover:underline">
                      Kaldır
                    </button>
                  </span>
                </li>
              ))}
              {newFiles.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-2 rounded-md border border-dashed border-gbd-blue px-3 py-1.5 text-sm">
                  <span className="truncate">{f.name} <span className="text-xs text-gbd-blue">(yeni)</span></span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="text-xs text-gbd-grey">{fmtSize(f.size)}</span>
                    <button type="button" onClick={() => setNewFiles((cur) => cur.filter((_, j) => j !== i))} className="text-xs font-semibold text-red-600 hover:underline">
                      Kaldır
                    </button>
                  </span>
                </li>
              ))}
            </ul>
            <label className="mt-2 inline-block cursor-pointer text-sm font-semibold text-gbd-blue hover:underline">
              + Add files (PDF, Word, Excel, images; max {MAX_MB} MB each)
              <input ref={fileInput} type="file" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />
            </label>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={draft.pinned} onChange={(e) => setDraft({ ...draft, pinned: e.target.checked })} />
            En üste sabitle
          </label>
          {msg && <Message kind={msg.kind}>{msg.text}</Message>}
          <div className="flex gap-3">
            <button type="submit" disabled={busy} className={primaryButton}>
              {busy ? "Kaydediliyor..." : draft.id ? "Değişiklikleri kaydet" : "Yayınla"}
            </button>
            {draft.id && (
              <button type="button" onClick={reset} className={secondaryButton}>
                Düzenlemeden vazgeç
              </button>
            )}
          </div>
        </form>
      </Card>

      <Card title="Yayınlananlar" action={items ? `${items.length}` : undefined}>
        {!items ? (
          <Muted>Yükleniyor...</Muted>
        ) : items.length === 0 ? (
          <Muted>Henüz yayın yok.</Muted>
        ) : (
          <ul className="divide-y divide-gbd-line/70">
            {items.map((a) => {
              const open = openId === a.id;
              const files = a.attachments ?? [];
              return (
                <li key={a.id} className={`py-3 ${draft.id === a.id ? "bg-gbd-mist/60" : ""}`}>
                  <button type="button" onClick={() => setOpenId(open ? null : a.id)} className="flex w-full items-start justify-between gap-3 text-left" aria-expanded={open}>
                    <span className="min-w-0">
                      <span className="block font-semibold text-gbd-navy hover:text-gbd-blue">
                        {a.pinned && <span className="mr-2 rounded bg-gbd-gold px-1.5 text-[10px] font-bold uppercase">Sabit</span>}
                        {a.title}
                      </span>
                      <span className="block text-xs text-gbd-grey">
                        {new Date(a.published_at).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}
                        {files.length > 0 && ` · ${files.length} ek`}
                      </span>
                    </span>
                    <span className="shrink-0 text-lg text-gbd-grey">{open ? "−" : "+"}</span>
                  </button>
                  {open && (
                    <div className="mt-3 space-y-2 rounded-lg bg-gbd-mist/40 p-3">
                      {a.body ? <p className="whitespace-pre-line text-sm">{a.body}</p> : <p className="text-sm text-gbd-grey">Metin yok.</p>}
                      {a.link_url && (
                        <a href={a.link_url} target="_blank" rel="noopener noreferrer" className="block text-sm text-gbd-blue hover:underline">
                          {a.link_url}
                        </a>
                      )}
                      <AttachmentList files={files} />
                      <div className="flex gap-4 pt-2 text-xs font-semibold">
                        <button onClick={() => edit(a)} className="text-gbd-navy hover:underline">
                          Düzenle
                        </button>
                        <button onClick={() => togglePin(a)} className="text-gbd-blue hover:underline">
                          {a.pinned ? "Sabitlemeyi kaldır" : "Sabitle"}
                        </button>
                        <button onClick={() => remove(a)} className="text-red-600 hover:underline">
                          Sil
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </main>
  );
}
