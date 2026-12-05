"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { PHOTO_BUCKET, useSignedUrls } from "@/lib/storage";
import type { ActivityArea } from "@/lib/types";
import { Avatar } from "@/components/avatar";
import { Field, Message, inputClass, primaryButton, secondaryButton } from "@/components/form";
import {
  COMPANY_TYPES,
  EMPLOYEE_RANGES,
  MEMBERSHIP_OPTIONS,
  typeLabel,
  CompanyLogo,
  LOGO_BUCKET,
  uploadCompanyLogo,
  type Company,
  type CompanyPerson,
  type CompanyProfile,
} from "@/lib/companies";
import { PhoneInput, formatPhone, normalizePhone, phoneIsValid, telHref } from "@/components/phone-input";
import { CityInput } from "@/components/city-field";

export function CompanyPage() {
  return <Gate need="member">{(s) => <View myMemberId={s.access.member_id} />}</Gate>;
}

function View({ myMemberId }: { myMemberId: string | null }) {
  const { id } = useParams<{ id: string }>();
  const [p, setP] = useState<CompanyProfile | null | undefined>(undefined);
  const [edit, setEdit] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [logoBusy, setLogoBusy] = useState(false);
  const logo = useSignedUrls(LOGO_BUCKET, [p?.company.logo_path])[p?.company.logo_path ?? ""] ?? null;
  const photos = useSignedUrls(PHOTO_BUCKET, (p?.people ?? []).map((x) => x.photo_path));

  const load = useCallback(async () => {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return setP(null);
    const { data } = await createClient().rpc("company_profile", { p_company_id: id });
    setP((data as CompanyProfile) ?? null);
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the database
    load();
  }, [load]);

  if (p === undefined) return <p className="text-gbd-grey">Yükleniyor...</p>;
  if (p === null) return <p className="rounded-xl border border-gbd-line bg-gbd-mist/50 p-6">Bu şirket rehberde yok.</p>;

  const c = p.company;
  const current = p.people.filter((x) => x.current);
  const previous = p.people.filter((x) => !x.current);
  const linked = myMemberId && p.people.some((x) => x.member_id === myMemberId);

  async function joinRequest() {
    const title = prompt(`${c.name} şirketindeki unvanınız (isteğe bağlı)`);
    if (title === null) return;
    const { error } = await createClient().rpc("request_affiliation", { p_company_id: c.id, p_title: title || null });
    setMsg(error ? { kind: "error", text: error.message } : { kind: "ok", text: "Talebiniz gönderildi. GBD onayladığında burada görüneceksiniz." });
  }

  return (
    <div className="space-y-6">
      <Link href="/portal/companies" className="text-sm font-semibold text-gbd-blue hover:underline">
        &larr; Şirketler
      </Link>

      <section className="rounded-xl border border-gbd-line bg-white p-6">
        <div className="flex flex-wrap items-start gap-4">
          {p.can_edit ? (
            <label className="group relative cursor-pointer text-center" title="Logoyu değiştir">
              <CompanyLogo url={logo} name={c.name} size={88} />
              <span className="mt-1 block text-xs font-semibold text-gbd-blue group-hover:underline">
                {logoBusy ? "Yükleniyor..." : c.logo_path ? "Logoyu değiştir" : "Logo ekle"}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  setLogoBusy(true);
                  const err = await uploadCompanyLogo(c.id, file, c.logo_path);
                  setLogoBusy(false);
                  setMsg(err ? { kind: "error", text: err } : { kind: "ok", text: "Logo güncellendi." });
                  load();
                }}
              />
            </label>
          ) : (
            <CompanyLogo url={logo} name={c.name} size={88} />
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold text-gbd-navy">{c.name}</h1>
            {c.legal_name && c.legal_name !== c.name && <p className="text-sm text-gbd-grey">{c.legal_name}</p>}
            <p className="text-sm text-gbd-grey">{[c.city, c.country].filter(Boolean).join(", ")}</p>
            {c.status === "pending" && (
              <p className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">Onay bekliyor</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {p.can_edit && !edit && (
              <button type="button" onClick={() => setEdit(true)} className={secondaryButton}>
                Şirket bilgilerini düzenle
              </button>
            )}
            {myMemberId && !linked && (
              <button type="button" onClick={joinRequest} className={secondaryButton}>
                Burada çalışıyorum
              </button>
            )}
          </div>
        </div>
        {msg && (
          <div className="mt-3">
            <Message kind={msg.kind}>{msg.text}</Message>
          </div>
        )}

        {edit ? (
          <EditCompany
            p={p}
            onDone={(text) => {
              setEdit(false);
              setMsg({ kind: "ok", text });
              load();
            }}
            onCancel={() => setEdit(false)}
          />
        ) : (
          <>
            {[...c.types, ...p.area_names].length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {c.types.map((t) => (
                  <span key={t} className="rounded-full bg-gbd-navy px-2.5 py-0.5 text-xs font-semibold text-white">
                    {typeLabel(t)}
                  </span>
                ))}
                {p.area_names.map((t) => (
                  <span key={t} className="rounded-full bg-gbd-mist px-2.5 py-0.5 text-xs font-semibold text-gbd-navy">
                    {t}
                  </span>
                ))}
              </div>
            )}
            {c.description && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed">{c.description}</p>}
            <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {c.founded_year && (
                <Info label="Kuruluş">
                  {c.founded_year}
                  {new Date().getFullYear() - c.founded_year > 0 && ` (${new Date().getFullYear() - c.founded_year} yıllık)`}
                </Info>
              )}
              {c.employee_range && <Info label="Çalışan sayısı">{c.employee_range}</Info>}
              {c.address && <Info label="Adres">{c.address}</Info>}
              {c.branches && <Info label="Diğer ofisler">{c.branches}</Info>}
              {c.phone && (
                <Info label="Telefon">
                  <a href={telHref(c.phone)} className="text-gbd-blue hover:underline">
                    {formatPhone(c.phone)}
                  </a>
                </Info>
              )}
              {c.email && (
                <Info label="E-posta">
                  <a href={`mailto:${c.email}`} className="text-gbd-blue hover:underline">
                    {c.email}
                  </a>
                </Info>
              )}
              {c.website && (
                <Info label="Web sitesi">
                  <a href={c.website} target="_blank" rel="noopener noreferrer" className="text-gbd-blue hover:underline">
                    {c.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                  </a>
                </Info>
              )}
              {c.memberships.length > 0 && (
                <Info label="Üyelikler">{c.memberships.join(", ")}</Info>
              )}
              {c.linkedin_url && (
                <Info label="LinkedIn">
                  <a href={c.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-gbd-blue hover:underline">
                    Şirket sayfası
                  </a>
                </Info>
              )}
            </dl>
          </>
        )}
      </section>

      <People title="Burada çalışan GBD üyeleri" people={current} photos={photos} managers={p.managers} empty="Henüz bağlı üye yok." />
      {previous.length > 0 && <People title="Daha önce burada çalışanlar" people={previous} photos={photos} managers={[]} />}
    </div>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wide text-gbd-grey">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function People({
  title,
  people,
  photos,
  managers,
  empty,
}: {
  title: string;
  people: CompanyPerson[];
  photos: Record<string, string>;
  managers: string[];
  empty?: string;
}) {
  return (
    <section className="rounded-xl border border-gbd-line p-6">
      <h2 className="text-lg font-bold uppercase tracking-wide text-gbd-navy">
        {title} {people.length > 0 && <span className="text-gbd-grey">({people.length})</span>}
      </h2>
      {people.length === 0 ? (
        <p className="mt-2 text-gbd-grey">{empty}</p>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {people.map((x) => (
            <li key={x.member_id}>
              <Link href={`/portal/members/${x.member_id}`} className="flex items-center gap-3 rounded-lg p-2 hover:bg-gbd-mist/60">
                <Avatar url={x.photo_path ? photos[x.photo_path] : null} first={x.first_name} last={x.last_name} size={44} />
                <span className="min-w-0">
                  <span className="block font-semibold text-gbd-navy">
                    {x.first_name} {x.last_name}
                    {managers.includes(x.member_id) && (
                      <span className="ml-2 rounded-full bg-gbd-mist px-2 py-0.5 text-[10px] font-bold uppercase text-gbd-navy">Sayfa yöneticisi</span>
                    )}
                  </span>
                  <span className="block truncate text-sm text-gbd-grey">{x.title ?? x.headline}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function EditCompany({ p, onDone, onCancel }: { p: CompanyProfile; onDone: (msg: string) => void; onCancel: () => void }) {
  const [f, setF] = useState<Company>(p.company);
  const [areaIds, setAreaIds] = useState<number[]>(p.areas);
  const [allAreas, setAllAreas] = useState<ActivityArea[]>([]);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    createClient()
      .from("activity_areas")
      .select("id, slug, name")
      .order("sort_order")
      .then(({ data }) => setAllAreas((data as ActivityArea[]) ?? []));
  }, []);

  const text = (k: keyof Company, label: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <input value={(f[k] as string | null) ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={inputClass} />
    </Field>
  );
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const chip = (on: boolean) =>
    `rounded-full border px-2.5 py-1 text-xs ${on ? "border-gbd-navy bg-gbd-navy text-white" : "border-gbd-line bg-white text-gbd-navy"}`;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const supabase = createClient();
    const year = f.founded_year;
    if (year !== null && (year < 1800 || year > new Date().getFullYear())) {
      setBusy(false);
      return setError("Kuruluş yılını kontrol edin.");
    }
    if (!phoneIsValid(f.phone)) {
      setBusy(false);
      return setError("Telefon numarası eksik veya hatalı.");
    }
    if (logoFile) {
      const err = await uploadCompanyLogo(f.id, logoFile, f.logo_path);
      if (err) {
        setBusy(false);
        return setError(err);
      }
    }
    const { error } = await supabase.rpc("update_company", {
      p_company_id: f.id,
      p: { ...f, logo_path: undefined, phone: normalizePhone(f.phone), areas: areaIds },
    });
    setBusy(false);
    if (error) return setError(error.message);
    onDone("Şirket sayfası güncellendi.");
  }

  return (
    <form onSubmit={save} className="mt-6 space-y-4 border-t border-gbd-line pt-6">
      <div className="grid gap-3 sm:grid-cols-2">
        {text("name", "Şirket adı")}
        {text("legal_name", "Ticari unvan", "Tescilli unvan, ör. ... Denizcilik Ltd. Sti.")}
        <Field label="Şehir">
          <CityInput value={f.city ?? ""} onChange={(v) => setF({ ...f, city: v })} />
        </Field>
        {text("country", "Ülke")}
        <Field label="Telefon">
          <PhoneInput value={f.phone} onChange={(v) => setF({ ...f, phone: v })} />
        </Field>
        {text("email", "E-posta")}
        {text("website", "Web sitesi")}
        {text("linkedin_url", "LinkedIn sayfası", "https://www.linkedin.com/company/...")}
      </div>
      {text("address", "Adres")}
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Kuruluş yılı">
          <input
            inputMode="numeric"
            maxLength={4}
            value={f.founded_year ?? ""}
            onChange={(e) => setF({ ...f, founded_year: e.target.value ? Number(e.target.value.replace(/\D/g, "")) || null : null })}
            placeholder="ör. 1998"
            className={inputClass}
          />
        </Field>
        <Field label="Çalışan sayısı">
          <select value={f.employee_range ?? ""} onChange={(e) => setF({ ...f, employee_range: e.target.value || null })} className={inputClass}>
            <option value="">Belirtilmedi</option>
            {EMPLOYEE_RANGES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Diğer ofisler" hint="ör. Izmir, Mersin, Piraeus">
          <input maxLength={300} value={f.branches ?? ""} onChange={(e) => setF({ ...f, branches: e.target.value })} className={inputClass} />
        </Field>
      </div>
      <div>
        <span className="text-sm font-medium text-gbd-grey">Üyelikler</span>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {MEMBERSHIP_OPTIONS.map((m) => (
            <button key={m} type="button" onClick={() => setF({ ...f, memberships: toggle(f.memberships, m) })} className={chip(f.memberships.includes(m))}>
              {m}
            </button>
          ))}
        </div>
      </div>
      <Field label="Şirket hakkında">
        <textarea rows={4} value={f.description ?? ""} onChange={(e) => setF({ ...f, description: e.target.value })} className={inputClass} />
      </Field>
      <div>
        <span className="text-sm font-medium text-gbd-grey">Şirket türü</span>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {COMPANY_TYPES.map((t) => (
            <button key={t} type="button" onClick={() => setF({ ...f, types: toggle(f.types, t) })} className={chip(f.types.includes(t))}>
              {typeLabel(t)}
            </button>
          ))}
        </div>
      </div>
      <div>
        <span className="text-sm font-medium text-gbd-grey">Faaliyet alanları</span>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {allAreas.map((a) => (
            <button key={a.id} type="button" onClick={() => setAreaIds(toggle(areaIds, a.id))} className={chip(areaIds.includes(a.id))}>
              {a.name}
            </button>
          ))}
        </div>
      </div>
      <Field label="Logo" hint="PNG, JPEG, WebP veya SVG, en fazla 1 MB.">
        <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)} className="mt-1 block text-sm" />
      </Field>
      {error && <Message kind="error">{error}</Message>}
      <div className="flex gap-2">
        <button disabled={busy} className={primaryButton}>
          {busy ? "Kaydediliyor..." : "Kaydet"}
        </button>
        <button type="button" onClick={onCancel} className={secondaryButton}>
          Vazgeç
        </button>
      </div>
    </form>
  );
}
