"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { Field, Message, inputClass, primaryButton } from "@/components/form";
import type { ActivityArea } from "@/lib/types";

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
      <div className="flex items-center gap-5">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gbd-navy text-2xl font-bold text-white">
          {member.first_name[0]}
          {member.last_name[0]}
        </div>
        <div>
          <h1 className="text-3xl font-extrabold uppercase text-gbd-navy">
            {member.first_name} {member.last_name}
          </h1>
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
