"use client";

import { useEffect, useState } from "react";

// Fetches JSON from one of the portal's own API routes.
export function useJson<T>(url: string | null): { data: T | null; error: boolean } {
  const [state, setState] = useState<{ url: string | null; data: T | null; error: boolean }>({
    url: null,
    data: null,
    error: false,
  });

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    fetch(url)
      .then((r) => (r.ok ? (r.json() as Promise<T>) : Promise.reject(new Error(String(r.status)))))
      .then((data) => !cancelled && setState({ url, data, error: false }))
      .catch(() => !cancelled && setState({ url, data: null, error: true }));
    return () => {
      cancelled = true;
    };
  }, [url]);

  return state.url === url ? { data: state.data, error: state.error } : { data: null, error: false };
}
