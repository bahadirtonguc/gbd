"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { inputClass, primaryButton, secondaryButton } from "@/components/form";
import type { ActivityArea, DirectoryEntry } from "@/lib/types";
import { Avatar } from "@/components/avatar";
import { PHOTO_BUCKET, useSignedUrls } from "@/lib/storage";
import { contactLinks, downloadVcard, vcard } from "@/lib/contact";

function fetchMembers(q: string, c: string, a: string) {
  return createClient().rpc("search_members", {
    p_query: q || null,
    p_city: c || null,
    p_area: a || null,
    p_limit: 100,
  });
}

export default function DirectoryPage() {
  return (
    <Gate need="member">
      {(state) => <Directory email={state.user.email ?? ""} />}
    </Gate>
  );
}

function Directory({ email }: { email: string }) {
  const [areas, setAreas] = useState<ActivityArea[]>([]);
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [area, setArea] = useState("");
  const [results, setResults] = useState<DirectoryEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const photos = useSignedUrls(PHOTO_BUCKET, (results ?? []).map((m) => m.photo_path));

  const search = useCallback(async (q: string, c: string, a: string) => {
    setBusy(true);
    setError(null);
    const { data, error } = await fetchMembers(q, c, a);
    setBusy(false);
    if (error) return setError(error.message);
    setResults(data as DirectoryEntry[]);
  }, []);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("activity_areas")
      .select("id, slug, name")
      .order("sort_order")
      .then(({ data }) => setAreas((data as ActivityArea[]) ?? []));
    fetchMembers("", "", "").then(({ data, error }) => {
      if (error) setError(error.message);
      else setResults(data as DirectoryEntry[]);
    });
  }, []);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    search(query, city, area);
  }

  function clear() {
    setQuery("");
    setCity("");
    setArea("");
    search("", "", "");
  }

  return (
    <main className="mx-auto w-full max-w-7xl space-y-8 px-6 py-10">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gbd-blue">Signed in as {email}</p>
        <h1 className="mt-1 text-3xl font-light uppercase text-gbd-navy">
          Member <span className="font-extrabold">directory</span>
        </h1>
      </div>

      <form onSubmit={onSubmit} className="grid gap-4 rounded-xl border border-gbd-line bg-gbd-mist/40 p-5 md:grid-cols-4">
        <label className="block md:col-span-2">
          <span className="text-sm font-medium text-gbd-grey">Name, company, title, segment or language</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} className={inputClass} placeholder="e.g. Deniz Shipping" />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-gbd-grey">City</span>
          <input value={city} onChange={(e) => setCity(e.target.value)} className={inputClass} placeholder="e.g. Iskenderun" />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-gbd-grey">Activity area</span>
          <select value={area} onChange={(e) => setArea(e.target.value)} className={inputClass}>
            <option value="">All areas</option>
            {areas.map((a) => (
              <option key={a.id} value={a.slug}>{a.name}</option>
            ))}
          </select>
        </label>
        <div className="flex gap-3 md:col-span-4">
          <button type="submit" disabled={busy} className={primaryButton}>{busy ? "Searching..." : "Search"}</button>
          <button type="button" onClick={clear} className={secondaryButton}>Clear</button>
        </div>
      </form>

      {error && <p className="text-red-600">{error}</p>}

      {results && (
        <section className="space-y-4">
          <p className="text-sm text-gbd-grey">
            {results.length === 0 ? "No members found." : `${results.length} member${results.length === 1 ? "" : "s"} found.`}
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {results.map((m) => (
              <MemberCard key={m.member_id} m={m} photo={m.photo_path ? photos[m.photo_path] : null} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

function MemberCard({ m, photo }: { m: DirectoryEntry; photo: string | null }) {
  const city = m.city ?? m.company_city;
  const links = contactLinks(m);
  const years = m.in_shipping_since ? new Date().getFullYear() - m.in_shipping_since : null;
  const web = m.website_url && /^https?:\/\//i.test(m.website_url) ? m.website_url : null;
  const linkedin = m.linkedin_url && /^https?:\/\//i.test(m.linkedin_url) ? m.linkedin_url : null;
  return (
    <article className="flex gap-4 rounded-xl border border-gbd-line p-5">
      <Avatar url={photo} first={m.first_name} last={m.last_name} />
      <div className="min-w-0 flex-1 space-y-1">
        <h2 className="text-lg font-bold text-gbd-navy">
          <a href={`/portal/members/${m.member_id}`} className="hover:text-gbd-blue hover:underline">{m.first_name} {m.last_name}</a>
        </h2>
        {m.headline && <p className="text-sm font-semibold text-gbd-ink">{m.headline}</p>}
        {(m.title || m.company_name) && (
          <p className="text-gbd-ink">
            {m.title}
            {m.title && m.company_name && " · "}
            {m.company_name && <span className="font-semibold">{m.company_name}</span>}
          </p>
        )}
        <p className="text-sm text-gbd-grey">
          {[city, years !== null && years >= 0 ? `${years} years in shipping` : null, m.languages.length ? m.languages.join(", ") : null]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {(m.segments.length > 0 || m.areas.length > 0) && (
          <div className="flex flex-wrap gap-1 pt-1">
            {m.segments.map((a) => (
              <span key={`s-${a}`} className="rounded-full bg-gbd-navy px-2 py-0.5 text-xs font-semibold text-white">{a}</span>
            ))}
            {m.areas.map((a) => (
              <span key={a} className="rounded-full bg-gbd-mist px-2 py-0.5 text-xs font-semibold text-gbd-navy">{a}</span>
            ))}
          </div>
        )}
        {links.length > 0 && (
          <ul className="grid gap-x-4 gap-y-0.5 pt-2 text-sm sm:grid-cols-2">
            {links.map((l) => (
              <li key={l.key} className="min-w-0 truncate">
                <span className="text-xs text-gbd-grey">
                  {l.label}
                  {m.preferred_contact === l.key && <span className="ml-1 rounded bg-gbd-gold px-1 text-[10px] font-bold uppercase text-gbd-navy">preferred</span>}
                  :{" "}
                </span>
                {l.href ? (
                  <a href={l.href} target={l.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="text-gbd-blue hover:underline">
                    {l.value}
                  </a>
                ) : (
                  <span>{l.value}</span>
                )}
              </li>
            ))}
          </ul>
        )}
        {m.office_address && <p className="whitespace-pre-line pt-1 text-xs text-gbd-grey">{m.office_address}</p>}
        <div className="flex flex-wrap gap-x-4 pt-1 text-sm font-semibold">
          {linkedin && <a href={linkedin} target="_blank" rel="noopener noreferrer" className="text-gbd-blue hover:underline">LinkedIn</a>}
          {web && <a href={web} target="_blank" rel="noopener noreferrer" className="text-gbd-blue hover:underline">Website</a>}
          <button type="button" onClick={() => downloadVcard(`${m.first_name}-${m.last_name}`, vcard(m))} className="text-gbd-blue hover:underline">
            Save contact (vCard)
          </button>
          <a href={`/portal/members/${m.member_id}`} className="text-gbd-blue hover:underline">Full profile</a>
        </div>
        {m.bio && <p className="whitespace-pre-line pt-2 text-sm text-gbd-ink">{m.bio}</p>}
      </div>
    </article>
  );
}
