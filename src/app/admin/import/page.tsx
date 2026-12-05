"use client";

import { trError } from "@/lib/errors";
import { useEffect, useState } from "react";
import Link from "next/link";
import { readSheet } from "read-excel-file/browser";
import { createClient } from "@/lib/supabase/client";
import { mapSheet, type MappedSheet } from "@/lib/import/members";

type RowReport = {
  row: number;
  uye_no?: string;
  name?: string;
  status: "created" | "updated" | "unchanged" | "error";
  company?: string | null;
  company_status?: "created" | "matched" | null;
  notes?: string[];
  message?: string;
};

type ImportResult = {
  dry_run: boolean;
  summary: {
    total: number;
    created: number;
    updated: number;
    unchanged: number;
    errors: number;
    companies_created: number;
    with_notes: number;
  };
  rows: RowReport[];
};

type Access = "checking" | "signed-out" | "not-admin" | "admin";

export default function ImportPage() {
  const [access, setAccess] = useState<Access>("checking");
  const [fileName, setFileName] = useState<string | null>(null);
  const [sheet, setSheet] = useState<MappedSheet | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [rpcError, setRpcError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return setAccess("signed-out");
      const { data: admin } = await supabase
        .from("admins")
        .select("user_id")
        .eq("user_id", data.user.id)
        .maybeSingle();
      setAccess(admin ? "admin" : "not-admin");
    })();
  }, []);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setSheet(null);
    setResult(null);
    setReadError(null);
    setRpcError(null);
    setFileName(file?.name ?? null);
    if (!file) return;
    try {
      // Numbers are kept as written (no float formatting of member numbers or phones).
      const data = await readSheet<string>(file, { parseNumber: (s) => s });
      setSheet(mapSheet(data));
    } catch (err) {
      setReadError(err instanceof Error ? err.message : String(err));
    }
  }

  async function run(dryRun: boolean) {
    if (!sheet) return;
    if (!dryRun && !confirm(`${sheet.rows.length} satır üye veritabanına aktarılsın mı?`)) return;
    setBusy(true);
    setRpcError(null);
    const { data, error } = await createClient().rpc("admin_import_members", {
      p_rows: sheet.rows,
      p_dry_run: dryRun,
      p_file_name: fileName,
    });
    setBusy(false);
    if (error) return setRpcError(error.message);
    setResult(data as ImportResult);
  }

  if (access === "checking") return <Shell><p>Yetki kontrol ediliyor...</p></Shell>;
  if (access === "signed-out")
    return (
      <Shell>
        <p>
          Önce <Link href="/login" className="underline">giriş yapın</Link>.
        </p>
      </Shell>
    );
  if (access === "not-admin") return <Shell><p>Bu sayfa yalnızca dernek yöneticileri içindir.</p></Shell>;

  const canImport = sheet && sheet.missing.length === 0 && sheet.rows.length > 0;
  const lastWasDryRun = result?.dry_run === true;

  return (
    <Shell>
      <ol className="list-decimal space-y-1 pl-5 text-sm text-gbd-grey">
        <li>Üye listesini (.xlsx) seçin. Sütunlar: Ad, Soyad, Sirket, Unvan, Sehir, Telefon, E-posta, Uye no. Türkçe karakterler otomatik olarak İngilizce harflere çevrilir.</li>
        <li>Kontrolü çalıştırın. Hiçbir şey kaydedilmez; ne olacağını gösteren bir rapor alırsınız.</li>
        <li>Rapor doğruysa aktarın. Aynı dosyayı tekrar çalıştırmak güvenlidir: anahtar Uye no sütunudur.</li>
      </ol>

      <input
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={onFile}
        className="block text-sm"
      />

      {readError && <p className="text-red-600">Dosya okunamadı: {readError}</p>}

      {sheet && (
        <section className="space-y-2 text-sm">
          <p>
            <strong>{sheet.rows.length}</strong> satır bulundu.
          </p>
          {sheet.missing.length > 0 && (
            <p className="text-red-600">Eksik zorunlu sütunlar: {sheet.missing.join(", ")}</p>
          )}
          {sheet.ignoredHeaders.length > 0 && (
            <p className="text-gbd-grey">Yok sayılan sütunlar: {sheet.ignoredHeaders.join(", ")}</p>
          )}
          {sheet.phoneWarnings > 0 && (
            <p className="text-amber-700">
              {sheet.phoneWarnings} telefon numarası 5xxxxxxxxx biçiminde: Excel baştaki 0’ı silmiş olabilir.
              Önemliyse Excel’de Telefon sütununu Metin olarak biçimlendirip tekrar kaydedin.
            </p>
          )}
          <div className="flex gap-3">
            <button
              onClick={() => run(true)}
              disabled={!canImport || busy}
              className="rounded-md border border-gbd-navy px-4 py-2 font-semibold uppercase tracking-wide text-gbd-navy hover:bg-gbd-mist disabled:opacity-50"
            >
              {busy ? "Çalışıyor..." : "1. Kontrol et (deneme)"}
            </button>
            <button
              onClick={() => run(false)}
              disabled={!canImport || busy || !lastWasDryRun}
              title={lastWasDryRun ? "" : "Önce kontrolü çalıştırın"}
              className="rounded bg-gbd-navy px-4 py-2 font-semibold uppercase tracking-wide text-white hover:bg-gbd-navy-dark disabled:opacity-50"
            >
              2. Aktar
            </button>
          </div>
        </section>
      )}

      {rpcError && <p className="text-red-600">{trError(rpcError)}</p>}

      {result && <Report result={result} />}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-6 py-10">
      <h1 className="text-2xl font-extrabold uppercase tracking-wide text-gbd-navy">Üye aktarımı</h1>
      {children}
    </main>
  );
}

function Report({ result }: { result: ImportResult }) {
  const s = result.summary;
  const interesting = result.rows.filter(
    (r) => r.status === "error" || (r.notes && r.notes.length > 0) || r.company_status === "created",
  );
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold uppercase tracking-wide text-gbd-navy">
        {result.dry_run ? "Kontrol sonucu (hiçbir şey kaydedilmedi)" : "Aktarım tamamlandı"}
      </h2>
      <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-6">
        <Stat label="Satır" value={s.total} />
        <Stat label={result.dry_run ? "Eklenecek" : "Eklenen"} value={s.created} />
        <Stat label={result.dry_run ? "Güncellenecek" : "Güncellenen"} value={s.updated} />
        <Stat label="Değişmeyen" value={s.unchanged} />
        <Stat label="Yeni şirket" value={s.companies_created} />
        <Stat label="Hata" value={s.errors} danger={s.errors > 0} />
      </div>
      {interesting.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gbd-line">
              <tr>
                <th className="py-2 pr-3">Satır</th>
                <th className="py-2 pr-3">Uye no</th>
                <th className="py-2 pr-3">Ad soyad</th>
                <th className="py-2 pr-3">Durum</th>
                <th className="py-2 pr-3">Şirket</th>
                <th className="py-2">Notlar</th>
              </tr>
            </thead>
            <tbody>
              {interesting.map((r) => (
                <tr key={r.row} className="border-b border-gbd-line align-top">
                  <td className="py-2 pr-3">{r.row}</td>
                  <td className="py-2 pr-3">{r.uye_no}</td>
                  <td className="py-2 pr-3">{r.name}</td>
                  <td className={`py-2 pr-3 ${r.status === "error" ? "text-red-600" : ""}`}>{r.status}</td>
                  <td className="py-2 pr-3">
                    {r.company}
                    {r.company_status === "created" && <span className="text-amber-700"> (yeni)</span>}
                  </td>
                  <td className="py-2">{[r.message, ...(r.notes ?? [])].filter(Boolean).join(" / ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Stat({ label, value, danger }: { label: string; value: number; danger?: boolean }) {
  return (
    <div className="rounded-lg border border-gbd-line bg-gbd-mist/50 p-3">
      <div className="text-gbd-grey">{label}</div>
      <div className={`text-xl font-semibold ${danger ? "text-red-600" : ""}`}>{value}</div>
    </div>
  );
}
