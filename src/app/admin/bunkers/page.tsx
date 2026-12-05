"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { Message, inputClass, primaryButton } from "@/components/form";
import { Card, Muted } from "@/components/dashboard/card";
import { seriesOf, type BunkerRow } from "@/components/dashboard/bunker-board";
import { BUNKER_GRADES, BUNKER_PORTS } from "@/lib/reference/bunkers";

export default function AdminBunkersPage() {
  return <Gate need="admin">{() => <Editor />}</Gate>;
}

function load() {
  return createClient().from("bunker_prices").select("id, port, grade, as_of, price").order("as_of", { ascending: false }).limit(1500);
}

function today() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" });
}

function Editor() {
  const [rows, setRows] = useState<BunkerRow[] | null>(null);
  const [date, setDate] = useState(today);
  const [values, setValues] = useState<Record<string, string>>({});
  const [extraPort, setExtraPort] = useState("");
  const [extraPorts, setExtraPorts] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const refresh = useCallback(() => load().then(({ data }) => setRows((data as BunkerRow[]) ?? [])), []);
  useEffect(() => {
    load().then(({ data }) => setRows((data as BunkerRow[]) ?? []));
  }, []);

  const known = BUNKER_PORTS.map((p) => p.port);
  const fromData = [...new Set((rows ?? []).map((r) => r.port))].filter((p) => !known.includes(p));
  const portList = [...known, ...fromData, ...extraPorts.filter((p) => !known.includes(p) && !fromData.includes(p))];
  const s = seriesOf(rows ?? []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const entries = Object.entries(values)
      .filter(([, v]) => v.trim())
      .map(([k, v]) => {
        const [port, grade] = k.split("|");
        return { port, grade, as_of: date, price: Number(v.replace(/[\s,]/g, "")) };
      });
    if (entries.length === 0) return setMsg({ kind: "error", text: "En az bir fiyat girin." });
    if (entries.some((r) => !Number.isFinite(r.price) || r.price <= 0 || r.price >= 10000))
      return setMsg({ kind: "error", text: "Fiyatlar USD/ton cinsinden sayı olmalı." });
    const { error } = await createClient().from("bunker_prices").upsert(entries, { onConflict: "port,grade,as_of" });
    if (error) return setMsg({ kind: "error", text: error.message });
    setValues({});
    setMsg({ kind: "ok", text: `${date} için ${entries.length} fiyat kaydedildi.` });
    refresh();
  }

  async function remove(r: BunkerRow) {
    if (!confirm(`${r.as_of} tarihli ${r.port} ${r.grade} silinsin mi?`)) return;
    await createClient().from("bunker_prices").delete().eq("id", r.id);
    refresh();
  }

  const dates = [...new Set((rows ?? []).map((r) => r.as_of))].slice(0, 15);

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 sm:px-6 py-8">
      <Card title="Bunker fiyatı girin (USD/ton)">
        <form onSubmit={save} className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <label className="block">
              <span className="text-sm font-medium text-gbd-grey">Tarih</span>
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gbd-grey">Başka liman ekle</span>
              <span className="flex gap-2">
                <input value={extraPort} onChange={(e) => setExtraPort(e.target.value)} placeholder="ör. Novorossiysk" className={inputClass} />
                <button
                  type="button"
                  onClick={() => {
                    const p = extraPort.trim();
                    if (p.length >= 2) setExtraPorts((cur) => [...cur, p]);
                    setExtraPort("");
                  }}
                  className="rounded-md border border-gbd-navy px-3 text-sm font-semibold text-gbd-navy"
                >
                  Ekle
                </button>
              </span>
            </label>
          </div>
          <div className="overflow-x-auto">
            <table className="text-sm">
              <thead className="text-xs uppercase tracking-wide text-gbd-grey">
                <tr>
                  <th className="pb-2 pr-4 text-left">Liman</th>
                  {BUNKER_GRADES.map((g) => (
                    <th key={g} className="pb-2 pr-3 text-left">{g}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {portList.map((port) => (
                  <tr key={port}>
                    <td className="py-1 pr-4 font-semibold text-gbd-navy">{port}</td>
                    {BUNKER_GRADES.map((g) => {
                      const last = s.get(`${port}|${g}`)?.[0];
                      return (
                        <td key={g} className="py-1 pr-3">
                          <input
                            inputMode="decimal"
                            aria-label={`${port} ${g}`}
                            value={values[`${port}|${g}`] ?? ""}
                            placeholder={last ? String(Number(last.price)) : ""}
                            onChange={(e) => setValues((v) => ({ ...v, [`${port}|${g}`]: e.target.value }))}
                            className="w-28 rounded-md border border-gbd-line px-2 py-1 tabular-nums"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {msg && <Message kind={msg.kind}>{msg.text}</Message>}
          <button type="submit" className={primaryButton}>
            Kaydet
          </button>
          <p className="text-xs text-gbd-grey">
            Grey numbers are the last saved prices. Fill only the cells you have; saving the same date again overwrites
            those cells. Share only prices GBD is allowed to pass on (for example quotes from member bunker suppliers).
          </p>
        </form>
      </Card>

      <Card title="Son kayıtlar">
        {!rows ? (
          <Muted>Yükleniyor...</Muted>
        ) : rows.length === 0 ? (
          <Muted>Henüz fiyat yok.</Muted>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wide text-gbd-grey">
                <tr>
                  <th className="pb-2 pr-3 text-left">Tarih</th>
                  <th className="pb-2 pr-3 text-left">Liman</th>
                  {BUNKER_GRADES.map((g) => (
                    <th key={g} className="pb-2 pr-3 text-right">{g}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dates.flatMap((d) =>
                  portList
                    .filter((p) => rows.some((r) => r.as_of === d && r.port === p))
                    .map((p) => (
                      <tr key={`${d}-${p}`} className="border-t border-gbd-line/70">
                        <td className="py-1.5 pr-3">{d}</td>
                        <td className="py-1.5 pr-3">{p}</td>
                        {BUNKER_GRADES.map((g) => {
                          const r = rows.find((x) => x.as_of === d && x.port === p && x.grade === g);
                          return (
                            <td key={g} className="py-1.5 pr-3 text-right tabular-nums">
                              {r ? (
                                <button title="Bu fiyatı sil" onClick={() => remove(r)} className="hover:text-red-600 hover:line-through">
                                  {Number(r.price).toLocaleString("tr-TR")}
                                </button>
                              ) : (
                                <span className="text-gbd-line">-</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    )),
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </main>
  );
}
