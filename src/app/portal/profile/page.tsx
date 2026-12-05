"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { Field, Message, inputClass, primaryButton, secondaryButton } from "@/components/form";
import type { ActivityArea } from "@/lib/types";
import { Avatar } from "@/components/avatar";
import { CV_BUCKET, PHOTO_BUCKET, openPrivateFile, useSignedUrls } from "@/lib/storage";
import { CONTACT_LABELS, LANGUAGE_OPTIONS, SEGMENT_OPTIONS } from "@/lib/contact";
import { QrCard } from "@/components/qr-card";
import { BirthdayGreeting, useBirthdays } from "@/components/birthday";

// Fields a member can put on the public card, with labels.
const CARD_FIELDS: [string, string][] = [
  ["photo", "Photo"], ["email", "E-mail"], ["mobile", "Mobile"], ["phone", "Office phone"], ["whatsapp", "WhatsApp"],
  ["teams", "Teams"], ["telegram", "Telegram"], ["skype", "Skype"], ["wechat", "WeChat"], ["signal", "Signal"],
  ["linkedin", "LinkedIn"], ["website", "Website"], ["office_address", "Office address"], ["bio", "Bio"],
];

// Version of the KVKK consent text the member agreed to. Change it whenever
// the text below changes, so it is clear which text each member accepted.
const KVKK_VERSION = "draft-1";

type Member = {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  mobile: string | null;
  city: string | null;
  bio: string | null;
  linkedin_url: string | null;
  email_visibility: "members" | "admins";
  phone_visibility: "members" | "admins";
  is_listed: boolean;
  kvkk_consent_at: string | null;
  photo_path: string | null;
  headline: string | null;
  cv_path: string | null;
  cv_shared: boolean;
  cv_updated_at: string | null;
  open_to_work: boolean;
  whatsapp: string | null;
  telegram: string | null;
  wechat: string | null;
  signal: string | null;
  teams: string | null;
  skype: string | null;
  website_url: string | null;
  office_address: string | null;
  languages: string[];
  segments: string[];
  in_shipping_since: number | null;
  preferred_contact: string | null;
  birth_date: string | null;
  birthday_visible: boolean;
  card_enabled: boolean;
  card_fields: string[];
  card_token: string;
};

type Affiliation = {
  id: string;
  title: string | null;
  is_primary: boolean;
  company: { name: string; city: string | null } | null;
};

export default function ProfilePage() {
  return (
    <Gate need="member">
      {(state) =>
        state.access.member_id ? (
          <Profile memberId={state.access.member_id} />
        ) : (
          <main className="mx-auto max-w-3xl px-6 py-16">
            <p className="rounded-xl border border-gbd-line bg-gbd-mist/50 p-6">
              This is an admin account without a member profile.
            </p>
          </main>
        )
      }
    </Gate>
  );
}

function Profile({ memberId }: { memberId: string }) {
  const [member, setMember] = useState<Member | null>(null);
  const [affiliations, setAffiliations] = useState<Affiliation[]>([]);
  const [membershipNo, setMembershipNo] = useState<string | null>(null);
  const [areas, setAreas] = useState<ActivityArea[]>([]);
  const [myAreas, setMyAreas] = useState<number[]>([]);
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    (async () => {
      const [m, a, all, mine, ms] = await Promise.all([
        supabase.from("members").select("*").eq("id", memberId).single(),
        supabase
          .from("affiliations")
          .select("id, title, is_primary, company:companies(name, city)")
          .eq("member_id", memberId)
          .order("is_primary", { ascending: false }),
        supabase.from("activity_areas").select("id, slug, name").order("sort_order"),
        supabase.from("member_activity_areas").select("area_id").eq("member_id", memberId),
        supabase.from("memberships").select("membership_number").eq("member_id", memberId).limit(1).maybeSingle(),
      ]);
      if (m.data) {
        setMember(m.data as Member);
        setConsent(!!m.data.kvkk_consent_at);
      }
      setAffiliations((a.data as unknown as Affiliation[]) ?? []);
      setAreas((all.data as ActivityArea[]) ?? []);
      setMyAreas(((mine.data as { area_id: number }[]) ?? []).map((r) => r.area_id));
      setMembershipNo(ms.data?.membership_number ?? null);
    })();
  }, [memberId]);

  if (!member) return <main className="px-6 py-16">Loading...</main>;
  return <ProfileView member={member} setMember={setMember} affiliations={affiliations} membershipNo={membershipNo}
    areas={areas} myAreas={myAreas} setMyAreas={setMyAreas} consent={consent} setConsent={setConsent}
    status={status} setStatus={setStatus} busy={busy} setBusy={setBusy} />;
}

type Setter<T> = React.Dispatch<React.SetStateAction<T>>;

function ProfileView({ member, setMember, affiliations, membershipNo, areas, myAreas, setMyAreas, consent, setConsent,
  status, setStatus, busy, setBusy }: {
  member: Member; setMember: Setter<Member | null>; affiliations: Affiliation[]; membershipNo: string | null;
  areas: ActivityArea[]; myAreas: number[]; setMyAreas: Setter<number[]>; consent: boolean; setConsent: Setter<boolean>;
  status: { kind: "ok" | "error"; text: string } | null; setStatus: Setter<{ kind: "ok" | "error"; text: string } | null>;
  busy: boolean; setBusy: Setter<boolean>;
}) {
  const photoUrl = useSignedUrls(PHOTO_BUCKET, [member.photo_path])[member.photo_path ?? ""] ?? null;
  const [uploading, setUploading] = useState<string | null>(null);
  const birthdays = useBirthdays();
  const [origin] = useState(() => window.location.origin);

  async function newCardLink() {
    if (!confirm("Create a new link? QR codes you already printed or shared will stop working.")) return;
    const { data, error } = await createClient().rpc("regenerate_card_token");
    if (error) return setStatus({ kind: "error", text: error.message });
    setMember((m) => (m ? { ...m, card_token: data as string } : m));
  }

  async function upload(kind: "photo" | "cv", picked: File | undefined) {
    if (!picked) return;
    let file: File = picked;
    if (kind === "photo") {
      // Phone photos are large: shrink to at most 800 px as JPEG before uploading.
      const small = await shrinkPhoto(picked);
      if (!small) return setStatus({ kind: "error", text: "This photo format cannot be read. Please use a JPG or PNG." });
      file = small;
    }
    const limit = kind === "photo" ? 2 : 5;
    if (file.size > limit * 1024 * 1024) return setStatus({ kind: "error", text: `The file is larger than ${limit} MB.` });
    if (kind === "cv" && file.type !== "application/pdf") return setStatus({ kind: "error", text: "Please upload your CV as a PDF." });
    setUploading(kind);
    setStatus(null);
    const supabase = createClient();
    const bucket = kind === "photo" ? PHOTO_BUCKET : CV_BUCKET;
    const ext = kind === "cv" ? "pdf" : file.type.split("/")[1].replace("jpeg", "jpg");
    const path = `${member.id}/${kind}-${Date.now()}.${ext}`;
    const old = kind === "photo" ? member.photo_path : member.cv_path;
    const up = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type });
    if (up.error) {
      setUploading(null);
      return setStatus({ kind: "error", text: up.error.message });
    }
    const patch = kind === "photo" ? { photo_path: path } : { cv_path: path, cv_updated_at: new Date().toISOString() };
    const { error } = await supabase.from("members").update(patch).eq("id", member.id);
    if (!error && old) await supabase.storage.from(bucket).remove([old]);
    setUploading(null);
    if (error) return setStatus({ kind: "error", text: error.message });
    setMember((m) => (m ? { ...m, ...patch } : m));
    setStatus({ kind: "ok", text: kind === "photo" ? "Photo updated." : "CV uploaded." });
  }

  async function removeFile(kind: "photo" | "cv") {
    const path = kind === "photo" ? member.photo_path : member.cv_path;
    if (!path || !confirm(kind === "photo" ? "Remove your photo?" : "Remove your CV from the CV bank?")) return;
    const supabase = createClient();
    const patch = kind === "photo" ? { photo_path: null } : { cv_path: null, cv_updated_at: null, cv_shared: false };
    const { error } = await supabase.from("members").update(patch).eq("id", member.id);
    if (error) return setStatus({ kind: "error", text: error.message });
    await supabase.storage.from(kind === "photo" ? PHOTO_BUCKET : CV_BUCKET).remove([path]);
    setMember((m) => (m ? { ...m, ...patch } : m));
  }

  function set<K extends keyof Member>(key: K, value: Member[K]) {
    setMember((m) => (m ? { ...m, [key]: value } : m));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!member) return;
    const linkedin = member.linkedin_url?.trim() || null;
    if (linkedin && !/^https?:\/\//i.test(linkedin)) {
      return setStatus({ kind: "error", text: "LinkedIn address must start with https://" });
    }
    const website = member.website_url?.trim() || null;
    if (website && !/^https?:\/\//i.test(website)) {
      return setStatus({ kind: "error", text: "Website must start with https://" });
    }
    const since = member.in_shipping_since ? Number(member.in_shipping_since) : null;
    if (since !== null && (!Number.isInteger(since) || since < 1950 || since > new Date().getFullYear())) {
      return setStatus({ kind: "error", text: "In shipping since: enter a year, e.g. 2005." });
    }
    const t = (v: string | null) => v?.trim() || null;
    setBusy(true);
    setStatus(null);
    const supabase = createClient();
    const hadConsent = !!member.kvkk_consent_at;
    const { error } = await supabase
      .from("members")
      .update({
        phone: member.phone?.trim() || null,
        mobile: member.mobile?.trim() || null,
        city: member.city?.trim() || null,
        bio: member.bio?.trim() || null,
        linkedin_url: linkedin,
        whatsapp: t(member.whatsapp),
        telegram: t(member.telegram),
        wechat: t(member.wechat),
        signal: t(member.signal),
        teams: t(member.teams),
        skype: t(member.skype),
        website_url: website,
        office_address: t(member.office_address),
        languages: member.languages,
        segments: member.segments,
        in_shipping_since: since,
        preferred_contact: member.preferred_contact || null,
        birth_date: member.birth_date || null,
        birthday_visible: !!member.birth_date && member.birthday_visible,
        card_enabled: member.card_enabled,
        card_fields: member.card_fields,
        headline: member.headline?.trim().slice(0, 160) || null,
        open_to_work: member.open_to_work,
        cv_shared: consent && member.is_listed && !!member.cv_path && member.cv_shared,
        email_visibility: member.email_visibility,
        phone_visibility: member.phone_visibility,
        is_listed: consent && member.is_listed,
        kvkk_consent_at: consent ? (hadConsent ? member.kvkk_consent_at : new Date().toISOString()) : null,
        kvkk_consent_version: consent ? KVKK_VERSION : null,
      })
      .eq("id", member.id);

    let areaError = null;
    if (!error) {
      const del = await supabase.from("member_activity_areas").delete().eq("member_id", member.id);
      areaError = del.error;
      if (!areaError && myAreas.length > 0) {
        const ins = await supabase
          .from("member_activity_areas")
          .insert(myAreas.map((area_id) => ({ member_id: member.id, area_id })));
        areaError = ins.error;
      }
    }
    setBusy(false);
    const err = error ?? areaError;
    if (err) return setStatus({ kind: "error", text: err.message });
    if (!consent) set("is_listed", false);
    if (consent && !hadConsent) set("kvkk_consent_at", new Date().toISOString());
    if (!consent) set("kvkk_consent_at", null);
    setStatus({ kind: "ok", text: "Your profile is saved." });
  }

  return (
    <main className="mx-auto w-full max-w-4xl space-y-8 px-6 py-10">
      <BirthdayGreeting rows={birthdays} />
      <div className="flex items-center gap-5">
        <div className="flex flex-col items-center gap-1">
          <Avatar url={photoUrl} first={member.first_name} last={member.last_name} size={88} />
          <label className="cursor-pointer text-xs font-semibold text-gbd-blue hover:underline">
            {uploading === "photo" ? "Uploading..." : member.photo_path ? "Change photo" : "Add photo"}
            <input type="file" accept="image/*" className="hidden"
              onChange={(e) => upload("photo", e.target.files?.[0])} />
          </label>
          {member.photo_path && (
            <button type="button" onClick={() => removeFile("photo")} className="text-xs text-gbd-grey hover:underline">Remove</button>
          )}
        </div>
        <div>
          <h1 className="text-3xl font-extrabold uppercase text-gbd-navy">
            {member.first_name} {member.last_name}
          </h1>
          {member.headline && <p className="font-semibold text-gbd-ink">{member.headline}</p>}
          <p className="text-gbd-grey">
            {member.email}
            {membershipNo && <> &middot; Member no {membershipNo}</>}
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-gbd-line p-6">
        <h2 className="text-lg font-bold uppercase tracking-wide text-gbd-navy">Related companies</h2>
        {affiliations.length === 0 ? (
          <p className="mt-2 text-gbd-grey">No company linked yet. Contact GBD to add yours.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {affiliations.map((a) => (
              <li key={a.id} className="flex flex-wrap items-baseline gap-2">
                <span className="font-semibold">{a.company?.name}</span>
                {a.title && <span className="text-gbd-grey">{a.title}</span>}
                {a.company?.city && <span className="text-gbd-grey">&middot; {a.company.city}</span>}
                {a.is_primary ? (
                  <span className="rounded-full bg-gbd-mist px-2 py-0.5 text-xs font-semibold text-gbd-navy">Current</span>
                ) : (
                  <span className="text-xs text-gbd-grey">Previous</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <form onSubmit={save} className="space-y-6 rounded-xl border border-gbd-line p-6">
        <h2 className="text-lg font-bold uppercase tracking-wide text-gbd-navy">My details</h2>
        <Field label="Headline" hint="One line, e.g. Senior tanker broker, 15 years in Med and Black Sea trades.">
          <input maxLength={160} value={member.headline ?? ""} onChange={(e) => set("headline", e.target.value)} className={inputClass} />
        </Field>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="City">
            <input value={member.city ?? ""} onChange={(e) => set("city", e.target.value)} className={inputClass} />
          </Field>
          <Field label="LinkedIn" hint="https://www.linkedin.com/in/...">
            <input value={member.linkedin_url ?? ""} onChange={(e) => set("linkedin_url", e.target.value)} className={inputClass} />
          </Field>
          <Field label="Mobile">
            <input value={member.mobile ?? ""} onChange={(e) => set("mobile", e.target.value)} className={inputClass} />
          </Field>
          <Field label="Office phone">
            <input value={member.phone ?? ""} onChange={(e) => set("phone", e.target.value)} className={inputClass} />
          </Field>
        </div>
        <fieldset className="space-y-4 rounded-lg border border-gbd-line p-4">
          <legend className="px-1 text-sm font-bold uppercase tracking-wide text-gbd-navy">Messaging</legend>
          <p className="text-xs text-gbd-grey">
            WhatsApp, Telegram, Signal and WeChat follow your phone privacy setting below; Teams and Skype follow your
            e-mail setting.
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="WhatsApp" hint="Number with country code, e.g. +90 532 123 45 67">
              <input value={member.whatsapp ?? ""} onChange={(e) => set("whatsapp", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Microsoft Teams" hint="Your Teams sign-in e-mail">
              <input value={member.teams ?? ""} onChange={(e) => set("teams", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Telegram" hint="@username or number">
              <input value={member.telegram ?? ""} onChange={(e) => set("telegram", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Skype">
              <input value={member.skype ?? ""} onChange={(e) => set("skype", e.target.value)} className={inputClass} />
            </Field>
            <Field label="WeChat ID">
              <input value={member.wechat ?? ""} onChange={(e) => set("wechat", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Signal" hint="Number with country code">
              <input value={member.signal ?? ""} onChange={(e) => set("signal", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Preferred way to reach me">
              <select value={member.preferred_contact ?? ""} onChange={(e) => set("preferred_contact", e.target.value || null)} className={inputClass}>
                <option value="">No preference</option>
                {Object.entries(CONTACT_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </select>
            </Field>
          </div>
        </fieldset>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Website" hint="https://...">
            <input value={member.website_url ?? ""} onChange={(e) => set("website_url", e.target.value)} className={inputClass} />
          </Field>
          <Field label="In shipping since" hint="Year, e.g. 2005">
            <input inputMode="numeric" maxLength={4} value={member.in_shipping_since ?? ""}
              onChange={(e) => set("in_shipping_since", e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null)} className={inputClass} />
          </Field>
        </div>
        <Field label="Office address">
          <textarea rows={2} maxLength={300} value={member.office_address ?? ""} onChange={(e) => set("office_address", e.target.value)} className={inputClass} />
        </Field>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Date of birth (optional)" hint="Only you and GBD admins see the date. On your birthday GBD greets you on your dashboard.">
            <input type="date" value={member.birth_date ?? ""} onChange={(e) => set("birth_date", e.target.value || null)} className={inputClass} />
          </Field>
          <label className={`flex items-start gap-2 pt-7 ${member.birth_date ? "" : "opacity-50"}`}>
            <input type="checkbox" className="mt-1" disabled={!member.birth_date} checked={!!member.birth_date && member.birthday_visible}
              onChange={(e) => set("birthday_visible", e.target.checked)} />
            <span className="text-sm">Show my name in &quot;Birthdays today&quot; for other members (no year or date is shown).</span>
          </label>
        </div>

        <ChipField label="Segments I work in" options={SEGMENT_OPTIONS} value={member.segments} onChange={(v) => set("segments", v)} />
        <ChipField label="Languages" options={LANGUAGE_OPTIONS} value={member.languages} onChange={(v) => set("languages", v)} allowOther />

        <Field label="Short bio" hint="A few lines about your experience. Members see this in the directory.">
          <textarea rows={5} value={member.bio ?? ""} onChange={(e) => set("bio", e.target.value)} className={inputClass} />
        </Field>

        <fieldset>
          <legend className="text-sm font-medium text-gbd-grey">Activity areas</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {areas.map((a) => (
              <label key={a.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={myAreas.includes(a.id)}
                  onChange={(e) =>
                    setMyAreas((cur) => (e.target.checked ? [...cur, a.id] : cur.filter((id) => id !== a.id)))
                  }
                />
                {a.name}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset id="card" className="space-y-4 rounded-lg border border-gbd-line p-4">
          <legend className="px-1 text-sm font-bold uppercase tracking-wide text-gbd-navy">Digital business card &amp; QR code</legend>
          <label className="flex items-start gap-2">
            <input type="checkbox" className="mt-1" checked={member.card_enabled} onChange={(e) => set("card_enabled", e.target.checked)} />
            <span className="text-sm">
              Turn on my public card. Anyone with the link or QR code (also non-members) sees my name, title, company and
              the details I tick below.
            </span>
          </label>
          <div className={member.card_enabled ? "" : "pointer-events-none opacity-50"}>
            <p className="text-sm font-medium text-gbd-grey">Show on the card</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {CARD_FIELDS.map(([k, label]) => {
                const on = member.card_fields.includes(k);
                return (
                  <button key={k} type="button" onClick={() => set("card_fields", on ? member.card_fields.filter((x) => x !== k) : [...member.card_fields, k])}
                    className={`rounded-full border px-3 py-1 text-sm ${on ? "border-gbd-navy bg-gbd-navy text-white" : "border-gbd-line hover:border-gbd-blue"}`}>
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
          {member.card_enabled && (
            <div className="space-y-2 rounded-lg bg-gbd-mist/40 p-3">
              <QrCard url={`${origin}/card/${member.card_token}`} name={`${member.first_name}-${member.last_name}`} />
              <p className="text-xs text-gbd-grey">
                Save to apply changes to the card.{" "}
                <button type="button" onClick={newCardLink} className="font-semibold text-red-600 hover:underline">
                  Create a new link
                </button>{" "}
                if an old QR code should stop working.
              </p>
            </div>
          )}
        </fieldset>

        <fieldset id="cv" className="space-y-3 rounded-lg border border-gbd-line p-4">
          <legend className="px-1 text-sm font-bold uppercase tracking-wide text-gbd-navy">CV bank</legend>
          <div className="flex flex-wrap items-center gap-3">
            {member.cv_path ? (
              <>
                <button type="button" onClick={() => openPrivateFile(CV_BUCKET, member.cv_path!)} className={secondaryButton}>View my CV</button>
                <span className="text-sm text-gbd-grey">
                  Uploaded {member.cv_updated_at ? new Date(member.cv_updated_at).toLocaleDateString("en-GB") : ""}
                </span>
                <button type="button" onClick={() => removeFile("cv")} className="text-sm text-red-600 hover:underline">Remove</button>
              </>
            ) : (
              <span className="text-sm text-gbd-grey">No CV uploaded.</span>
            )}
            <label className="cursor-pointer text-sm font-semibold text-gbd-blue hover:underline">
              {uploading === "cv" ? "Uploading..." : member.cv_path ? "Replace (PDF, max 5 MB)" : "Upload CV (PDF, max 5 MB)"}
              <input type="file" accept="application/pdf" className="hidden" onChange={(e) => upload("cv", e.target.files?.[0])} />
            </label>
          </div>
          <label className={`flex items-start gap-2 ${consent && member.is_listed && member.cv_path ? "" : "opacity-50"}`}>
            <input type="checkbox" className="mt-1" disabled={!(consent && member.is_listed && member.cv_path)}
              checked={consent && member.is_listed && !!member.cv_path && member.cv_shared}
              onChange={(e) => set("cv_shared", e.target.checked)} />
            <span className="text-sm">Share my CV with other GBD members in the CV bank. (Needs KVKK consent and a directory listing.)</span>
          </label>
          <label className="flex items-start gap-2">
            <input type="checkbox" className="mt-1" checked={member.open_to_work} onChange={(e) => set("open_to_work", e.target.checked)} />
            <span className="text-sm">I am open to new opportunities.</span>
          </label>
        </fieldset>

        <fieldset className="space-y-3 rounded-lg bg-gbd-mist/50 p-4">
          <legend className="px-1 text-sm font-bold uppercase tracking-wide text-gbd-navy">Privacy (KVKK)</legend>
          <label className="flex items-start gap-2">
            <input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span className="text-sm">
              I consent to GBD processing my personal data shown on this page and sharing it with other GBD
              members through this portal, under KVKK (Law No. 6698). I can withdraw this consent at any time
              by unticking this box.
            </span>
          </label>
          <label className={`flex items-start gap-2 ${consent ? "" : "opacity-50"}`}>
            <input
              type="checkbox"
              className="mt-1"
              disabled={!consent}
              checked={consent && member.is_listed}
              onChange={(e) => set("is_listed", e.target.checked)}
            />
            <span className="text-sm">Show me in the member directory.</span>
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Who can see my e-mail">
              <select value={member.email_visibility} onChange={(e) => set("email_visibility", e.target.value as Member["email_visibility"])} className={inputClass}>
                <option value="members">All members</option>
                <option value="admins">GBD admins only</option>
              </select>
            </Field>
            <Field label="Who can see my phone numbers">
              <select value={member.phone_visibility} onChange={(e) => set("phone_visibility", e.target.value as Member["phone_visibility"])} className={inputClass}>
                <option value="members">All members</option>
                <option value="admins">GBD admins only</option>
              </select>
            </Field>
          </div>
        </fieldset>

        {status && <Message kind={status.kind}>{status.text}</Message>}
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Saving..." : "Save"}
        </button>
      </form>
    </main>
  );
}

// Toggle buttons for a list of options, with an optional free-text entry.
function ChipField({ label, options, value, onChange, allowOther = false }: {
  label: string; options: string[]; value: string[]; onChange: (v: string[]) => void; allowOther?: boolean;
}) {
  const [other, setOther] = useState("");
  const all = [...options, ...value.filter((v) => !options.includes(v))];
  return (
    <fieldset>
      <legend className="text-sm font-medium text-gbd-grey">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {all.map((o) => {
          const on = value.includes(o);
          return (
            <button key={o} type="button" onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}
              className={`rounded-full border px-3 py-1 text-sm ${on ? "border-gbd-navy bg-gbd-navy text-white" : "border-gbd-line text-gbd-ink hover:border-gbd-blue"}`}>
              {o}
            </button>
          );
        })}
        {allowOther && (
          <span className="flex items-center gap-1">
            <input value={other} onChange={(e) => setOther(e.target.value)} placeholder="Other" maxLength={30}
              className="w-28 rounded-full border border-gbd-line px-3 py-1 text-sm" />
            <button type="button" onClick={() => { const v = other.trim(); if (v && !value.includes(v)) onChange([...value, v]); setOther(""); }}
              className="text-sm font-semibold text-gbd-blue">Add</button>
          </span>
        )}
      </div>
    </fieldset>
  );
}

async function shrinkPhoto(file: File, max = 800): Promise<File | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : null;
  } catch {
    return null;
  }
}
