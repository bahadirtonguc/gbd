"use client";

import { useState } from "react";
import type { NewsData, NewsItem, NewsLang } from "@/lib/feeds/news";
import { Card, Muted } from "./card";
import { timeAgo } from "./format";
import { useJson } from "./use-json";
import { useNow } from "./clocks";

export function NewsTicker() {
  const { data } = useJson<NewsData>("/api/feeds/news");
  const items = mix(data?.items ?? []).slice(0, 24);
  if (items.length === 0) return <div className="h-10 bg-gbd-navy" />;
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 gap-10 pr-10" aria-hidden={hidden}>
      {items.map((i) => (
        <a
          key={i.link}
          href={i.link}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={hidden ? -1 : undefined}
          className="whitespace-nowrap hover:text-gbd-gold"
        >
          <span className="mr-2 font-bold uppercase text-gbd-gold">{i.source}</span>
          {i.title}
        </a>
      ))}
    </div>
  );
  return (
    <div className="group flex h-10 items-center overflow-hidden bg-gbd-navy text-sm text-white">
      <span className="z-10 flex h-full shrink-0 items-center bg-gbd-gold px-4 text-xs font-extrabold uppercase tracking-widest text-gbd-navy">
        Denizcilik haberleri
      </span>
      <div className="flex animate-[ticker_160s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

// Turkish and international headlines, alternating.
function mix(items: NewsItem[]) {
  const tr = items.filter((i) => i.lang === "tr");
  const en = items.filter((i) => i.lang !== "tr");
  const out: NewsItem[] = [];
  for (let i = 0; i < Math.max(tr.length, en.length); i++) {
    if (tr[i]) out.push(tr[i]);
    if (en[i]) out.push(en[i]);
  }
  return out;
}

export function NewsList({ limit = 12 }: { limit?: number }) {
  const { data, error } = useJson<NewsData>("/api/feeds/news");
  const now = useNow();
  const [lang, setLang] = useState<NewsLang>("tr");
  const hasTr = !!data?.items.some((i) => i.lang === "tr");
  const shown = (data?.items ?? []).filter((i) => i.lang === (hasTr ? lang : "en")).slice(0, limit);
  const tab = (l: NewsLang, label: string) => (
    <button
      type="button"
      onClick={() => setLang(l)}
      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${lang === l ? "bg-gbd-navy text-white" : "text-gbd-grey hover:text-gbd-navy"}`}
    >
      {label}
    </button>
  );
  return (
    <Card title="Denizcilik haberleri" action={hasTr ? <span className="flex gap-1">{tab("tr", "Türkiye")}{tab("en", "Dünya")}</span> : undefined}>
      {error ? (
        <Muted>Haberler şu anda alınamıyor.</Muted>
      ) : !data ? (
        <Muted>Yükleniyor...</Muted>
      ) : shown.length === 0 ? (
        <Muted>Şu anda haber yok.</Muted>
      ) : (
        <ul className="divide-y divide-gbd-line/70">
          {shown.map((i) => (
            <li key={i.link} className="py-2.5">
              <a href={i.link} target="_blank" rel="noopener noreferrer" className="font-semibold text-gbd-ink hover:text-gbd-blue">
                {i.title}
              </a>
              <p className="text-xs text-gbd-grey">
                {i.source}
                {now && i.published && <> &middot; {timeAgo(i.published, now)}</>}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
