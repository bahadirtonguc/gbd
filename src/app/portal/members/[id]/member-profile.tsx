"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { PHOTO_BUCKET, useSignedUrls } from "@/lib/storage";
import type { DirectoryEntry } from "@/lib/types";
import { MemberCardView } from "@/components/member-card";

// A member's full profile, for other members (same rules as the directory).
export function MemberProfile() {
  return <Gate need="member">{() => <Profile />}</Gate>;
}

function Profile() {
  const { id } = useParams<{ id: string }>();
  const [m, setM] = useState<DirectoryEntry | null | undefined>(undefined);
  const photo = useSignedUrls(PHOTO_BUCKET, [m?.photo_path])[m?.photo_path ?? ""] ?? null;

  useEffect(() => {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return;
    createClient()
      .rpc("search_members", { p_member_id: id, p_limit: 1 })
      .then(({ data }) => setM(((data as DirectoryEntry[]) ?? [])[0] ?? null));
  }, [id]);

  if (m === undefined) return <p className="text-gbd-grey">Yükleniyor...</p>;
  if (m === null) return <p className="rounded-xl border border-gbd-line bg-gbd-mist/50 p-6">Bu üye rehberde yer almıyor.</p>;

  const years = m.in_shipping_since ? new Date().getFullYear() - m.in_shipping_since : null;
  const chips = [...m.segments, ...m.areas];
  return (
    <div className="space-y-4">
      <Link href="/portal/directory" className="text-sm font-semibold text-gbd-blue hover:underline">
        &larr; Üye rehberi
      </Link>
      <MemberCardView
        d={{ ...m, company: m.company_name, company_href: m.company_id ? `/portal/companies/${m.company_id}` : null, gbd_member: true }}
        photo={photo}
        extra={
          (chips.length > 0 || years !== null || m.languages.length > 0) && (
            <div className="space-y-2 text-sm">
              {(years !== null || m.languages.length > 0) && (
                <p className="text-gbd-grey">
                  {[years !== null && years >= 0 ? `${years} yıldır denizcilikte` : null, m.languages.length ? `Diller: ${m.languages.join(", ")}` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
              {chips.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {chips.map((c) => (
                    <span key={c} className="rounded-full bg-gbd-mist px-2 py-0.5 text-xs font-semibold text-gbd-navy">
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )
        }
      />
    </div>
  );
}
