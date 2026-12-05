"use client";

import { Gate } from "@/lib/access";
import { Card, Muted } from "@/components/dashboard/card";
import { BunkerCalculator, BunkerTable, FeedNote, useBunkerPrices } from "@/components/dashboard/bunker-board";
import { fmtDate } from "@/components/dashboard/format";
import { BUNKER_GRADES, GRADE_INFO } from "@/lib/reference/bunkers";

export default function BunkersPage() {
  return <Gate need="member">{() => <Bunkers />}</Gate>;
}

function Bunkers() {
  const rows = useBunkerPrices();
  const latest = rows?.reduce<string | undefined>((m, r) => (!m || r.as_of > m ? r.as_of : m), undefined);
  return (
    <main className="mx-auto w-full max-w-7xl space-y-4 px-6 py-8">
      <h1 className="text-3xl font-light uppercase text-gbd-navy">
        Bunker <span className="font-extrabold">prices</span>
      </h1>
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card title="Delivered prices, USD per tonne" action={latest ? `Updated ${fmtDate(latest)}` : undefined} className="lg:col-span-2">
          {!rows ? (
            <Muted>Loading...</Muted>
          ) : rows.length === 0 ? (
            <Muted>No bunker prices available right now.</Muted>
          ) : (
            <BunkerTable rows={rows} />
          )}
          <dl className="mt-4 space-y-1 text-xs text-gbd-grey">
            {BUNKER_GRADES.map((g) => (
              <div key={g}>
                <dt className="inline font-bold text-gbd-navy">{g}: </dt>
                <dd className="inline">{GRADE_INFO[g]}</dd>
              </div>
            ))}
            <div className="pt-2">
              <FeedNote />
            </div>
            <p className="pt-1">
              Indicative prices for information only. Change is since the previous entry; red means more
              expensive. Ask your bunker supplier for a firm quote.
            </p>
          </dl>
        </Card>
        {rows && rows.length > 0 ? <BunkerCalculator rows={rows} /> : null}
      </div>
    </main>
  );
}
