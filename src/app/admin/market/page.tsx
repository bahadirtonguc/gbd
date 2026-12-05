"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { Field, Message, inputClass, primaryButton } from "@/components/form";
import { Card, Muted } from "@/components/dashboard/card";
import { INDEX_CODES, INDEX_LABELS } from "@/components/dashboard/indices-card";

type Row = { id: number; code: string; as_of: string; value: number };

export default function AdminMarketPage() {
  return <Gate need="admin">{() => <Editor />}</Gate>;
}

function load() {
  return createClient().from("market_indices").select("id, code, as_of, value").order("as_of", { ascending: false }).limit(INDEX_CODES.length * 15);
}

function today() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" });
}

function Editor() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [date, setDate] = useState(today);
  const [values, setValues] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const refresh = useCallback(() => load().then(({ data }) => setRows((data as Row[]) ?? [])), []);
  useEffect(() => {
    load().then(({ data }) => setRows((data as Row[]) ?? []));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const entries = INDEX_CODES.filter((c) => values[c]?.trim()).map((code) => ({
      code,
      as_of: date,
      value: Number(values[code].replace(/[\s,]/g, "")),
    }));
    if (entries.length === 0) return setMsg({ kind: "error", text: "En az bir değer girin." });
    if (entries.some((r) => !Number.isFinite(r.value) || r.value < 0)) return setMsg({ kind: "error", text: "Değerler sayı olmalı." });
    const { error } = await createClient().from("market_indices").upsert(entries, { onConflict: "code,as_of" });
    if (error) return setMsg({ kind: "error", text: error.message });
    setValues({});
    setMsg({ kind: "ok", text: `${date} için ${entries.length} değer kaydedildi.` });
    refresh();
  }

  async function remove(r: Row) {
    if (!confirm(`${r.as_of} tarihli ${r.code} silinsin mi?`)) return;
    await createClient().from("market_indices").delete().eq("id", r.id);
    refresh();
  }

  const dates = [...new Set((rows ?? []).map((r) => r.as_of))];

  return (
    <main className="mx-auto grid w-full max-w-7xl gap-6 px-6 py-8 lg:grid-cols-3">
      <Card title="Kapanış değerlerini girin">
        <form onSubmit={save} className="space-y-4">
          <Field label="Tarih">
            <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
          </Field>
          {INDEX_CODES.map((code) => (
            <Field key={code} label={`${code} · ${INDEX_LABELS[code]}`}>
              <input
                inputMode="decimal"
                value={values[code] ?? ""}
                onChange={(e) => setValues((v) => ({ ...v, [code]: e.target.value }))}
                className={inputClass}
              />
            </Field>
          ))}
          {msg && <Message kind={msg.kind}>{msg.text}</Message>}
          <button type="submit" className={primaryButton}>
            Kaydet
          </button>
          <p className="text-xs text-gbd-grey">
            Baltic Exchange verileri lisanslıdır. Yalnızca GBD’nin üyeleriyle paylaşma hakkı olan değerleri girin. Aynı
            tarihi tekrar kaydetmek öncekinin üzerine yazar.
          </p>
        </form>
      </Card>

      <Card title="Son değerler" className="lg:col-span-2">
        {!rows ? (
          <Muted>Yükleniyor...</Muted>
        ) : rows.length === 0 ? (
          <Muted>Henüz değer yok.</Muted>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wide text-gbd-grey">
                <tr>
                  <th className="pb-2 pr-3 text-left">Tarih</th>
                  {INDEX_CODES.map((c) => (
                    <th key={c} className="pb-2 pr-3 text-right">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dates.map((d) => (
                  <tr key={d} className="border-t border-gbd-line/70">
                    <td className="py-1.5 pr-3">{d}</td>
                    {INDEX_CODES.map((c) => {
                      const r = rows.find((x) => x.as_of === d && x.code === c);
                      return (
                        <td key={c} className="py-1.5 pr-3 text-right tabular-nums">
                          {r ? (
                            <button title="Bu değeri sil" onClick={() => remove(r)} className="hover:text-red-600 hover:line-through">
                              {Number(r.value).toLocaleString("tr-TR")}
                            </button>
                          ) : (
                            <span className="text-gbd-line">-</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </main>
  );
}
