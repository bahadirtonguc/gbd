"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { COMPANY_TYPES, type CompanyRow, type MyAffiliation } from "@/lib/companies";
import { Field, Message, inputClass, primaryButton, secondaryButton } from "@/components/form";

const today = () => new Date().toISOString().slice(0, 10);
const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : "");

// "Related companies" on My profile: the member links themselves to companies;
// a GBD admin approves each link.
export function MyCompanies({ memberId }: { memberId: string }) {
  const [links, setLinks] = useState<MyAffiliation[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    const { data } = await createClient()
      .from("affiliations")
      .select("id, company_id, title, start_date, end_date, is_primary, status, review_note, company:companies(id, name, city, status)")
      .eq("member_id", memberId)
      .order("end_date", { ascending: false, nullsFirst: true })
      .order("start_date", { ascending: false });
    setLinks((data as unknown as MyAffiliation[]) ?? []);
  }, [memberId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the database
    load();
  }, [load]);

  const run = async (p: PromiseLike<{ error: { message: string } | null }>, ok: string) => {
    setMsg(null);
    const { error } = await p;
    if (error) return setMsg({ kind: "error", text: error.message });
    setMsg({ kind: "ok", text: ok });
    load();
  };

  const supabase = createClient();
  return (
    <section className="rounded-xl border border-gbd-line p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold uppercase tracking-wide text-gbd-navy">Related companies</h2>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className={secondaryButton}>
            + Add company
          </button>
        )}
      </div>
      <p className="mt-1 text-xs text-gbd-grey">
        Link yourself to the companies you work or worked for. GBD approves each link before it shows in the directory.
      </p>

      {msg && (
        <div className="mt-3">
          <Message kind={msg.kind}>{msg.text}</Message>
        </div>
      )}

      {links && links.length === 0 && !adding && <p className="mt-3 text-gbd-grey">No company linked yet.</p>}
      {links && links.length > 0 && (
        <ul className="mt-3 divide-y divide-gbd-line/70">
          {links.map((a) => (
            <LinkRow
              key={a.id}
              a={a}
              onSave={(title, start, end) =>
                run(
                  supabase.rpc("update_my_affiliation", { p_id: a.id, p_title: title, p_start_date: start || null, p_end_date: end || null }),
                  "Saved.",
                )
              }
              onLeft={() =>
                run(
                  supabase.rpc("update_my_affiliation", { p_id: a.id, p_title: a.title, p_start_date: a.start_date, p_end_date: today() }),
                  "Marked as a previous company.",
                )
              }
              onPrimary={() => run(supabase.rpc("set_my_primary_affiliation", { p_id: a.id }), "This is now your main company.")}
              onWithdraw={() => run(supabase.from("affiliations").delete().eq("id", a.id), "Removed.")}
            />
          ))}
        </ul>
      )}

      {adding && (
        <AddCompany
          onDone={(text) => {
            setAdding(false);
            setMsg({ kind: "ok", text });
            load();
          }}
          onCancel={() => setAdding(false)}
        />
      )}
    </section>
  );
}

function Badge({ a }: { a: MyAffiliation }) {
  const cls = "rounded-full px-2 py-0.5 text-xs font-semibold";
  if (a.status === "pending") return <span className={`${cls} bg-amber-100 text-amber-800`}>Waiting for GBD approval</span>;
  if (a.status === "rejected") return <span className={`${cls} bg-red-50 text-red-700`}>Not approved</span>;
  if (a.end_date) return <span className="text-xs text-gbd-grey">Previous</span>;
  if (a.is_primary) return <span className={`${cls} bg-gbd-navy text-white`}>Main company</span>;
  return <span className={`${cls} bg-gbd-mist text-gbd-navy`}>Current</span>;
}

function LinkRow({
  a,
  onSave,
  onLeft,
  onPrimary,
  onWithdraw,
}: {
  a: MyAffiliation;
  onSave: (title: string, start: string, end: string) => void;
  onLeft: () => void;
  onPrimary: () => void;
  onWithdraw: () => void;
}) {
  const [edit, setEdit] = useState(false);
  const [title, setTitle] = useState(a.title ?? "");
  const [start, setStart] = useState(a.start_date ?? "");
  const [end, setEnd] = useState(a.end_date ?? "");
  const approved = a.status === "approved";
  const link = "text-xs font-semibold text-gbd-blue hover:underline";

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-baseline gap-2">
        {approved && a.company ? (
          <Link href={`/portal/companies/${a.company.id}`} className="font-semibold text-gbd-navy hover:underline">
            {a.company.name}
          </Link>
        ) : (
          <span className="font-semibold">{a.company?.name}</span>
        )}
        {a.company?.status === "pending" && <span className="text-xs text-gbd-grey">(new company, suggested by you)</span>}
        {a.title && <span className="text-gbd-grey">{a.title}</span>}
        {(a.start_date || a.end_date) && (
          <span className="text-xs text-gbd-grey">
            {fmt(a.start_date) || "?"} - {a.end_date ? fmt(a.end_date) : "today"}
          </span>
        )}
        <Badge a={a} />
      </div>
      {a.status === "rejected" && a.review_note && <p className="mt-1 text-xs text-red-700">GBD note: {a.review_note}</p>}

      {edit ? (
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          <Field label="Title">
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Started">
            <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Left (blank = still here)">
            <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className={inputClass} />
          </Field>
          <div className="flex gap-2 sm:col-span-3">
            <button
              type="button"
              className={primaryButton}
              onClick={() => {
                onSave(title, start, end);
                setEdit(false);
              }}
            >
              Save
            </button>
            <button type="button" className={secondaryButton} onClick={() => setEdit(false)}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-1 flex flex-wrap gap-3">
          {a.status !== "rejected" && (
            <button type="button" className={link} onClick={() => setEdit(true)}>
              Edit
            </button>
          )}
          {approved && !a.end_date && !a.is_primary && (
            <button type="button" className={link} onClick={onPrimary}>
              Make main company
            </button>
          )}
          {approved && !a.end_date && (
            <button type="button" className={link} onClick={() => confirm(`Mark ${a.company?.name} as a previous company?`) && onLeft()}>
              I left this company
            </button>
          )}
          {!approved && (
            <button type="button" className={link} onClick={() => confirm("Remove this request?") && onWithdraw()}>
              {a.status === "pending" ? "Withdraw request" : "Remove"}
            </button>
          )}
        </div>
      )}
    </li>
  );
}

function AddCompany({ onDone, onCancel }: { onDone: (msg: string) => void; onCancel: () => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<CompanyRow[] | null>(null);
  const [pick, setPick] = useState<CompanyRow | null>(null);
  const [suggest, setSuggest] = useState(false);
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("");
  const [current, setCurrent] = useState(true);
  const [city, setCity] = useState("");
  const [website, setWebsite] = useState("");
  const [types, setTypes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = setTimeout(async () => {
      const { data, error } = await createClient().rpc("search_companies", { p_query: q.trim() });
      if (error) setError(error.message);
      else setHits((data as CompanyRow[]).slice(0, 8));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  async function submit() {
    setError(null);
    setBusy(true);
    const supabase = createClient();
    const { error } = suggest
      ? await supabase.rpc("suggest_company", {
          p: { name: q, city, website, types, title, start_date: start },
        })
      : await supabase.rpc("request_affiliation", {
          p_company_id: pick!.id,
          p_title: title || null,
          p_start_date: start || null,
          p_current: current,
        });
    setBusy(false);
    if (error) return setError(error.message);
    onDone(
      suggest
        ? "Thank you. GBD will check the new company and your link, then they appear in the directory."
        : "Request sent. Your link appears in the directory once GBD approves it.",
    );
  }

  return (
    <div className="mt-4 space-y-3 rounded-lg bg-gbd-mist/50 p-4">
      {!pick && !suggest && (
        <>
          <Field label="Search the company directory">
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Company name" className={inputClass} />
          </Field>
          {q.trim().length >= 2 && hits && (
            <ul className="divide-y divide-gbd-line rounded-md border border-gbd-line bg-white">
              {hits.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => setPick(c)} className="block w-full px-3 py-2 text-left hover:bg-gbd-mist">
                    <span className="font-semibold text-gbd-navy">{c.name}</span>
                    {c.city && <span className="text-sm text-gbd-grey"> &middot; {c.city}</span>}
                  </button>
                </li>
              ))}
              <li>
                <button type="button" onClick={() => setSuggest(true)} className="block w-full px-3 py-2 text-left text-sm font-semibold text-gbd-blue hover:bg-gbd-mist">
                  {hits.length ? "Not in the list?" : "No match."} Add &quot;{q.trim()}&quot; as a new company
                </button>
              </li>
            </ul>
          )}
        </>
      )}

      {(pick || suggest) && (
        <>
          <p className="text-sm">
            {suggest ? "New company: " : "Company: "}
            <span className="font-semibold text-gbd-navy">{suggest ? q.trim() : pick!.name}</span>{" "}
            <button
              type="button"
              className="text-xs font-semibold text-gbd-blue hover:underline"
              onClick={() => {
                setPick(null);
                setSuggest(false);
              }}
            >
              change
            </button>
          </p>
          {suggest && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="City">
                <input value={city} onChange={(e) => setCity(e.target.value)} className={inputClass} />
              </Field>
              <Field label="Website">
                <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="www.example.com" className={inputClass} />
              </Field>
              <div className="sm:col-span-2">
                <span className="text-sm font-medium text-gbd-grey">Company type</span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {COMPANY_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTypes((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))}
                      className={`rounded-full border px-2.5 py-1 text-xs ${types.includes(t) ? "border-gbd-navy bg-gbd-navy text-white" : "border-gbd-line bg-white text-gbd-navy"}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="My title">
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Dry cargo broker" className={inputClass} />
            </Field>
            <Field label="Started (optional)">
              <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={inputClass} />
            </Field>
          </div>
          {!suggest && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={current} onChange={(e) => setCurrent(e.target.checked)} />
              This is my current main company
            </label>
          )}
          <button type="button" disabled={busy} onClick={submit} className={primaryButton}>
            {busy ? "Sending..." : "Send to GBD for approval"}
          </button>
        </>
      )}

      {error && <Message kind="error">{error}</Message>}
      <button type="button" onClick={onCancel} className="text-xs font-semibold text-gbd-grey hover:underline">
        Cancel
      </button>
    </div>
  );
}
