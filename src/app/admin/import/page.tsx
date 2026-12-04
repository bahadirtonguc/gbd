"use client";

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
    if (!dryRun && !confirm(`Import ${sheet.rows.length} rows into the member database?`)) return;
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

  if (access === "checking") return <Shell><p>Checking access...</p></Shell>;
  if (access === "signed-out")
    return (
      <Shell>
        <p>
          Please <Link href="/login" className="underline">sign in</Link> first.
        </p>
      </Shell>
    );
  if (access === "not-admin") return <Shell><p>This page is for association admins only.</p></Shell>;

  const canImport = sheet && sheet.missing.length === 0 && sheet.rows.length > 0;
  const lastWasDryRun = result?.dry_run === true;

  return (
    <Shell>
      <ol className="list-decimal space-y-1 pl-5 text-sm text-gbd-grey">
        <li>Choose the member list (.xlsx). Columns: Ad, Soyad, Sirket, Unvan, Sehir, Telefon, E-posta, Uye no.</li>
        <li>Run the check. Nothing is saved; you get a report of what would happen.</li>
        <li>If the report looks right, import. Running the same file again is safe: Uye no is the key.</li>
      </ol>

      <input
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={onFile}
        className="block text-sm"
      />

      {readError && <p className="text-red-600">Could not read the file: {readError}</p>}

      {sheet && (
        <section className="space-y-2 text-sm">
          <p>
            <strong>{sheet.rows.length}</strong> rows found.
          </p>
          {sheet.missing.length > 0 && (
            <p className="text-red-600">Missing required columns: {sheet.missing.join(", ")}</p>
          )}
          {sheet.ignoredHeaders.length > 0 && (
            <p className="text-gbd-grey">Ignored columns: {sheet.ignoredHeaders.join(", ")}</p>
          )}
          {sheet.phoneWarnings > 0 && (
            <p className="text-amber-700">
              {sheet.phoneWarnings} phone numbers look like 5xxxxxxxxx: Excel may have dropped the leading 0.
              Format the Telefon column as Text in Excel and save again if that matters.
            </p>
          )}
          <div className="flex gap-3">
            <button
              onClick={() => run(true)}
              disabled={!canImport || busy}
              className="rounded-md border border-gbd-navy px-4 py-2 font-semibold uppercase tracking-wide text-gbd-navy hover:bg-gbd-mist disabled:opacity-50"
            >
              {busy ? "Working..." : "1. Check (dry run)"}
            </button>
            <button
              onClick={() => run(false)}
              disabled={!canImport || busy || !lastWasDryRun}
              title={lastWasDryRun ? "" : "Run the check first"}
              className="rounded bg-gbd-navy px-4 py-2 font-semibold uppercase tracking-wide text-white hover:bg-gbd-navy-dark disabled:opacity-50"
            >
              2. Import
            </button>
          </div>
        </section>
      )}

      {rpcError && <p className="text-red-600">{rpcError}</p>}

      {result && <Report result={result} />}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-6 py-10">
      <h1 className="text-2xl font-extrabold uppercase tracking-wide text-gbd-navy">Member import</h1>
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
        {result.dry_run ? "Check result (nothing saved)" : "Import finished"}
      </h2>
      <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-6">
        <Stat label="Rows" value={s.total} />
        <Stat label={result.dry_run ? "Would create" : "Created"} value={s.created} />
        <Stat label={result.dry_run ? "Would update" : "Updated"} value={s.updated} />
        <Stat label="Unchanged" value={s.unchanged} />
        <Stat label="New companies" value={s.companies_created} />
        <Stat label="Errors" value={s.errors} danger={s.errors > 0} />
      </div>
      {interesting.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gbd-line">
              <tr>
                <th className="py-2 pr-3">Row</th>
                <th className="py-2 pr-3">Uye no</th>
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Company</th>
                <th className="py-2">Notes</th>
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
                    {r.company_status === "created" && <span className="text-amber-700"> (new)</span>}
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
