"use client";

import { Avatar } from "@/components/avatar";
import { contactLinks, downloadVcard, vcard } from "@/lib/contact";

// What a full member profile or public card shows.
export type CardData = {
  first_name: string;
  last_name: string;
  headline?: string | null;
  company?: string | null;
  company_href?: string | null;
  title?: string | null;
  city?: string | null;
  email?: string | null;
  mobile?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  telegram?: string | null;
  wechat?: string | null;
  signal?: string | null;
  teams?: string | null;
  skype?: string | null;
  linkedin_url?: string | null;
  website_url?: string | null;
  office_address?: string | null;
  bio?: string | null;
  preferred_contact?: string | null;
  gbd_member?: boolean;
};

export function MemberCardView({ d, photo, extra }: { d: CardData; photo: string | null; extra?: React.ReactNode }) {
  const links = contactLinks(d);
  const http = (u?: string | null) => (u && /^https?:\/\//i.test(u) ? u : null);
  const linkedin = http(d.linkedin_url);
  const web = http(d.website_url);
  return (
    <article className="overflow-hidden rounded-2xl border border-gbd-line bg-white shadow-sm">
      <div className="flex items-center gap-5 bg-gbd-navy px-6 py-6 text-white">
        <Avatar url={photo} first={d.first_name} last={d.last_name} size={88} />
        <div className="min-w-0">
          <h1 lang="en" className="text-2xl font-extrabold uppercase">
            {d.first_name} {d.last_name}
          </h1>
          {d.headline && <p className="font-semibold text-white/90">{d.headline}</p>}
          {(d.title || d.company) && (
            <p className="text-white/80">
              {d.title}
              {d.title && d.company && " · "}
              {d.company_href ? (
                <a href={d.company_href} className="font-semibold text-white underline decoration-white/40 underline-offset-2 hover:decoration-white">
                  {d.company}
                </a>
              ) : (
                d.company
              )}
            </p>
          )}
          {d.city && <p className="text-sm text-white/70">{d.city}</p>}
          {d.gbd_member && (
            <span className="mt-2 inline-block rounded bg-gbd-gold px-2 py-0.5 text-[11px] font-bold uppercase text-gbd-navy">GBD üyesi</span>
          )}
        </div>
      </div>
      <div className="space-y-4 px-6 py-5">
        {extra}
        {links.length > 0 && (
          <ul className="space-y-1.5 text-sm">
            {links.map((l) => (
              <li key={l.key} className="flex gap-3">
                <span className="w-32 shrink-0 text-gbd-grey">
                  {l.label}
                  {d.preferred_contact === l.key && <span className="ml-1 rounded bg-gbd-gold px-1 text-[10px] font-bold uppercase text-gbd-navy">tercih</span>}
                </span>
                {l.href ? (
                  <a href={l.href} target={l.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="min-w-0 break-all text-gbd-blue hover:underline">
                    {l.value}
                  </a>
                ) : (
                  <span className="break-all">{l.value}</span>
                )}
              </li>
            ))}
          </ul>
        )}
        {d.office_address && <p className="whitespace-pre-line text-sm text-gbd-grey">{d.office_address}</p>}
        {d.bio && <p className="whitespace-pre-line text-sm">{d.bio}</p>}
        <div className="flex flex-wrap items-center gap-4 border-t border-gbd-line pt-4 text-sm font-semibold">
          <button
            type="button"
            onClick={() =>
              downloadVcard(
                `${d.first_name}-${d.last_name}`,
                vcard({ ...d, company_name: d.company ?? null }),
              )
            }
            className="rounded-md bg-gbd-navy px-4 py-2 text-white hover:bg-gbd-navy-dark"
          >
            Rehbere kaydet (vCard)
          </button>
          {linkedin && (
            <a href={linkedin} target="_blank" rel="noopener noreferrer" className="text-gbd-blue hover:underline">
              LinkedIn
            </a>
          )}
          {web && (
            <a href={web} target="_blank" rel="noopener noreferrer" className="text-gbd-blue hover:underline">
              Web sitesi
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
