"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { PHOTO_BUCKET, useSignedUrls } from "@/lib/storage";
import { MemberCardView, type CardData } from "@/components/member-card";

export function PublicCard() {
  const { token } = useParams<{ token: string }>();
  const [card, setCard] = useState<(CardData & { photo_path?: string }) | null | undefined>(undefined);
  const photo = useSignedUrls(PHOTO_BUCKET, [card?.photo_path])[card?.photo_path ?? ""] ?? null;

  useEffect(() => {
    createClient()
      .rpc("public_card", { p_token: token })
      .then(({ data }) => setCard((data as CardData & { photo_path?: string }) ?? null));
  }, [token]);

  if (card === undefined) return <p className="text-center text-gbd-grey">Loading...</p>;
  if (card === null)
    return (
      <p className="rounded-xl border border-gbd-line bg-gbd-mist/50 p-6 text-center">
        This card is not available. The member may have turned it off or created a new link.
      </p>
    );
  return (
    <div className="space-y-4">
      <MemberCardView d={card} photo={photo} />
      <p className="text-center text-xs text-gbd-grey">
        Digital card of a member of GBD, the Turkish Shipbrokers Association. Details are kept up to date by the member.
      </p>
    </div>
  );
}
