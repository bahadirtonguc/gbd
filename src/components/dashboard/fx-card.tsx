"use client";

import type { FxData } from "@/lib/feeds/fx";
import { Card, Muted } from "./card";
import { fmtDate, fmtNumber } from "./format";
import { useJson } from "./use-json";

export function FxCard({ full = false }: { full?: boolean }) {
  const { data, error } = useJson<FxData>("/api/feeds/fx");
  const rates = data?.rates ?? [];
  const shown = full ? rates : rates.filter((r) => ["USD", "EUR", "GBP", "CHF", "JPY", "CNY"].includes(r.code));

  return (
    <Card title="Exchange rates" action={data?.date ? `${data.source} · ${fmtDate(data.date)}` : undefined}>
      {error || data?.source === "unavailable" ? (
        <Muted>Rates are not available right now.</Muted>
      ) : !data ? (
        <Muted>Loading...</Muted>
      ) : (
        <>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-gbd-grey">
                <th className="pb-2 font-semibold">TRY per</th>
                <th className="pb-2 text-right font-semibold">Buying</th>
                <th className="pb-2 text-right font-semibold">Selling</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.code} className="border-t border-gbd-line/70">
                  <td className="py-1.5 font-bold text-gbd-navy">{r.code}</td>
                  <td className="py-1.5 text-right tabular-nums">{fmtNumber(r.buying, 4)}</td>
                  <td className="py-1.5 text-right tabular-nums">{fmtNumber(r.selling, 4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.eurUsd && (
            <p className="mt-3 rounded-md bg-gbd-mist px-3 py-2 text-sm">
              <span className="font-bold text-gbd-navy">EUR/USD</span>{" "}
              <span className="tabular-nums">{fmtNumber(data.eurUsd, 4)}</span>
            </p>
          )}
        </>
      )}
    </Card>
  );
}
