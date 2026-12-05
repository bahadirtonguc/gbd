"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { COMPANY_TYPES, EMPLOYEE_RANGES, typeLabel, uploadCompanyLogo, type CompanyRow, type MyAffiliation } from "@/lib/companies";
import { PhoneInput, normalizePhone, phoneIsValid } from "@/components/phone-input";
import { CityInput } from "@/components/city-field";
import { Field, Message, inputClass, primaryButton, secondaryButton } from "@/components/form";

const today = () => new Date().toISOString().slice(0, 10);
const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString("tr-TR", { month: "short", year: "numeric" }) : "");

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
        <h2 className="text-lg font-bold uppercase tracking-wide text-gbd-navy">Şirketlerim</h2>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className={secondaryButton}>
            + Şirket ekle
          </button>
        )}
      </div>
      <p className="mt-1 text-xs text-gbd-grey">
        Çalıştığınız veya daha önce çalıştığınız şirketlere kendinizi bağlayın. Her bağlantı, rehberde görünmeden önce GBD tarafından onaylanır.
      </p>

      {msg && (
        <div className="mt-3">
          <Message kind={msg.kind}>{msg.text}</Message>
        </div>
      )}

      {links && links.length === 0 && !adding && <p className="mt-3 text-gbd-grey">Henüz bağlı şirket yok.</p>}
      {links && links.length > 0 && (
        <ul className="mt-3 divide-y divide-gbd-line/70">
          {links.map((a) => (
            <LinkRow
              key={a.id}
              a={a}
              onSave={(title, start, end) =>
                run(
                  supabase.rpc("update_my_affiliation", { p_id: a.id, p_title: title, p_start_date: start || null, p_end_date: end || null }),
                  "Kaydedildi.",
                )
              }
              onLeft={() =>
                run(
                  supabase.rpc("update_my_affiliation", { p_id: a.id, p_title: a.title, p_start_date: a.start_date, p_end_date: today() }),
                  "Önceki şirket olarak işaretlendi.",
                )
              }
              onPrimary={() => run(supabase.rpc("set_my_primary_affiliation", { p_id: a.id }), "Artık ana şirketiniz bu.")}
              onWithdraw={() => run(supabase.from("affiliations").delete().eq("id", a.id), "Kaldırıldı.")}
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
  if (a.status === "pending") return <span className={`${cls} bg-amber-100 text-amber-800`}>GBD onayı bekleniyor</span>;
  if (a.status === "rejected") return <span className={`${cls} bg-red-50 text-red-700`}>Onaylanmadı</span>;
  if (a.end_date) return <span className="text-xs text-gbd-grey">Önceki</span>;
  if (a.is_primary) return <span className={`${cls} bg-gbd-navy text-white`}>Ana şirket</span>;
  return <span className={`${cls} bg-gbd-mist text-gbd-navy`}>Şu an</span>;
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
        {a.company?.status === "pending" && <span className="text-xs text-gbd-grey">(yeni şirket, sizin öneriniz)</span>}
        {a.title && <span className="text-gbd-grey">{a.title}</span>}
        {(a.start_date || a.end_date) && (
          <span className="text-xs text-gbd-grey">
            {fmt(a.start_date) || "?"} - {a.end_date ? fmt(a.end_date) : "bugün"}
          </span>
        )}
        <Badge a={a} />
      </div>
      {a.status === "rejected" && a.review_note && <p className="mt-1 text-xs text-red-700">GBD notu: {a.review_note}</p>}

      {edit ? (
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          <Field label="Unvan">
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Başlangıç">
            <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Ayrılış (boş = hâlâ burada)">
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
              Kaydet
            </button>
            <button type="button" className={secondaryButton} onClick={() => setEdit(false)}>
              Vazgeç
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-1 flex flex-wrap gap-3">
          {a.status !== "rejected" && (
            <button type="button" className={link} onClick={() => setEdit(true)}>
              Düzenle
            </button>
          )}
          {approved && !a.end_date && !a.is_primary && (
            <button type="button" className={link} onClick={onPrimary}>
              Ana şirket yap
            </button>
          )}
          {approved && !a.end_date && (
            <button type="button" className={link} onClick={() => confirm(`${a.company?.name} önceki şirketiniz olarak işaretlensin mi?`) && onLeft()}>
              Bu şirketten ayrıldım
            </button>
          )}
          {!approved && (
            <button type="button" className={link} onClick={() => confirm("Bu talep kaldırılsın mı?") && onWithdraw()}>
              {a.status === "pending" ? "Talebi geri çek" : "Kaldır"}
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
  const [contact, setContact] = useState({ phone: "", email: "", address: "", linkedin_url: "", founded_year: "", employee_range: "" });
  const [logoFile, setLogoFile] = useState<File | null>(null);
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
    if (suggest && !phoneIsValid(contact.phone)) return setError("Telefon numarası eksik veya hatalı.");
    const year = contact.founded_year ? Number(contact.founded_year) : null;
    if (year !== null && !(year >= 1800 && year <= new Date().getFullYear())) return setError("Kuruluş yılını kontrol edin.");
    setBusy(true);
    const supabase = createClient();
    const { data: newId, error } = suggest
      ? await supabase.rpc("suggest_company", {
          p: { name: q, city, website, types, title, start_date: start, ...contact, phone: normalizePhone(contact.phone) },
        })
      : await supabase.rpc("request_affiliation", {
          p_company_id: pick!.id,
          p_title: title || null,
          p_start_date: start || null,
          p_current: current,
        });
    if (!error && suggest && logoFile && typeof newId === "string") {
      const logoError = await uploadCompanyLogo(newId, logoFile, null);
      if (logoError) {
        setBusy(false);
        return onDone(`Şirket önerildi, ancak logo yüklenemedi: ${logoError}`);
      }
    }
    setBusy(false);
    if (error) return setError(error.message);
    onDone(
      suggest
        ? "Teşekkürler. GBD yeni şirketi ve bağlantınızı kontrol ettikten sonra rehberde görünecek."
        : "Talebiniz gönderildi. GBD onayladığında bağlantınız rehberde görünecek.",
    );
  }

  return (
    <div className="mt-4 space-y-3 rounded-lg bg-gbd-mist/50 p-4">
      {!pick && !suggest && (
        <>
          <Field label="Şirket rehberinde arayın">
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Şirket adı" className={inputClass} />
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
                  {hits.length ? "Listede yok mu?" : "Sonuç yok."} &quot;{q.trim()}&quot; adını yeni şirket olarak ekleyin
                </button>
              </li>
            </ul>
          )}
        </>
      )}

      {(pick || suggest) && (
        <>
          <p className="text-sm">
            {suggest ? "Yeni şirket: " : "Şirket: "}
            <span className="font-semibold text-gbd-navy">{suggest ? q.trim() : pick!.name}</span>{" "}
            <button
              type="button"
              className="text-xs font-semibold text-gbd-blue hover:underline"
              onClick={() => {
                setPick(null);
                setSuggest(false);
              }}
            >
              değiştir
            </button>
          </p>
          {suggest && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Şehir">
                <CityInput value={city} onChange={setCity} />
              </Field>
              <Field label="Web sitesi">
                <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="www.ornek.com" className={inputClass} />
              </Field>
              <Field label="Telefon">
                <PhoneInput value={contact.phone} onChange={(v) => setContact({ ...contact, phone: v })} />
              </Field>
              <Field label="E-posta">
                <input type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} placeholder="info@..." className={inputClass} />
              </Field>
              <Field label="LinkedIn sayfası">
                <input value={contact.linkedin_url} onChange={(e) => setContact({ ...contact, linkedin_url: e.target.value })} placeholder="https://www.linkedin.com/company/..." className={inputClass} />
              </Field>
              <Field label="Kuruluş yılı">
                <input inputMode="numeric" maxLength={4} value={contact.founded_year} onChange={(e) => setContact({ ...contact, founded_year: e.target.value.replace(/\D/g, "") })} placeholder="ör. 1998" className={inputClass} />
              </Field>
              <Field label="Çalışan sayısı">
                <select value={contact.employee_range} onChange={(e) => setContact({ ...contact, employee_range: e.target.value })} className={inputClass}>
                  <option value="">Belirtilmedi</option>
                  {EMPLOYEE_RANGES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="sm:col-span-2">
                <Field label="Şirket logosu (isteğe bağlı)" hint="PNG, JPEG, WebP veya SVG, en fazla 1 MB. Şirket sayfasında profil fotoğrafı olarak görünür.">
                  <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)} className="mt-1 block text-sm" />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Adres">
                  <input value={contact.address} onChange={(e) => setContact({ ...contact, address: e.target.value })} className={inputClass} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <span className="text-sm font-medium text-gbd-grey">Şirket türü</span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {COMPANY_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTypes((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))}
                      className={`rounded-full border px-2.5 py-1 text-xs ${types.includes(t) ? "border-gbd-navy bg-gbd-navy text-white" : "border-gbd-line bg-white text-gbd-navy"}`}
                    >
                      {typeLabel(t)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Unvanım">
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="ör. Dry cargo broker" className={inputClass} />
            </Field>
            <Field label="Başlangıç (isteğe bağlı)">
              <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={inputClass} />
            </Field>
          </div>
          {!suggest && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={current} onChange={(e) => setCurrent(e.target.checked)} />
              Şu anki ana şirketim
            </label>
          )}
          <button type="button" disabled={busy} onClick={submit} className={primaryButton}>
            {busy ? "Gönderiliyor..." : "GBD onayına gönder"}
          </button>
        </>
      )}

      {error && <Message kind="error">{error}</Message>}
      <button type="button" onClick={onCancel} className="text-xs font-semibold text-gbd-grey hover:underline">
        Vazgeç
      </button>
    </div>
  );
}
