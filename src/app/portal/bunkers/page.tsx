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
    <main className="mx-auto w-full max-w-7xl space-y-4 px-4 sm:px-6 py-8">
      <h1 className="text-3xl font-light uppercase text-gbd-navy">
        Bunker <span className="font-extrabold">fiyatları</span>
      </h1>
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card title="Teslim fiyatları, USD/ton" action={latest ? `Güncelleme: ${fmtDate(latest)}` : undefined} className="lg:col-span-2">
          {!rows ? (
            <Muted>Yükleniyor...</Muted>
          ) : rows.length === 0 ? (
            <Muted>Şu anda bunker fiyatı yok.</Muted>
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
              Fiyatlar yalnızca bilgi amaçlıdır. Değişim bir önceki kayda göredir; kırmızı, fiyatın arttığını gösterir.
              Kesin fiyat için bunker tedarikçinizden teklif alın.
            </p>
          </dl>
        </Card>
        {rows && rows.length > 0 ? <BunkerCalculator rows={rows} /> : null}
      </div>
    </main>
  );
}
