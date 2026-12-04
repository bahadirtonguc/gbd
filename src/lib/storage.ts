"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export const PHOTO_BUCKET = "member-photos";
export const CV_BUCKET = "member-cvs";

// Short-lived links to private files (member photos), fetched in one request.
export function useSignedUrls(bucket: string, paths: (string | null | undefined)[]): Record<string, string> {
  const wanted = [...new Set(paths.filter((p): p is string => !!p))].sort();
  const key = wanted.join("|");
  const [urls, setUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    const list = key ? key.split("|") : [];
    if (list.length === 0) return;
    let cancelled = false;
    createClient()
      .storage.from(bucket)
      .createSignedUrls(list, 3600)
      .then(({ data }) => {
        if (cancelled || !data) return;
        const map: Record<string, string> = {};
        for (const d of data) if (d.path && d.signedUrl) map[d.path] = d.signedUrl;
        setUrls((cur) => ({ ...cur, ...map }));
      });
    return () => {
      cancelled = true;
    };
  }, [bucket, key]);

  return urls;
}

export async function openPrivateFile(bucket: string, path: string) {
  const { data, error } = await createClient().storage.from(bucket).createSignedUrl(path, 300);
  if (error || !data) throw error ?? new Error("Could not open the file");
  window.open(data.signedUrl, "_blank", "noopener,noreferrer");
}
