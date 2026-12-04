"use client";

import type { NewsData } from "@/lib/feeds/news";
import { Card, Muted } from "./card";
import { timeAgo } from "./format";
import { useJson } from "./use-json";
import { useNow } from "./clocks";

export function NewsTicker() {
  const { data } = useJson<NewsData>("/api/feeds/news");
  const items = data?.items.slice(0, 20) ?? [];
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
        Shipping news
      </span>
      <div className="flex animate-[ticker_160s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

export function NewsList({ limit = 12 }: { limit?: number }) {
  const { data, error } = useJson<NewsData>("/api/feeds/news");
  const now = useNow();
  return (
    <Card
      title="Maritime news"
      action={data ? `${data.sources.filter((s) => s.ok).length} sources` : undefined}
    >
      {error ? (
        <Muted>News is not available right now.</Muted>
      ) : !data ? (
        <Muted>Loading...</Muted>
      ) : data.items.length === 0 ? (
        <Muted>No headlines right now.</Muted>
      ) : (
        <ul className="divide-y divide-gbd-line/70">
          {data.items.slice(0, limit).map((i) => (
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
