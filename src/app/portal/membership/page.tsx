"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Gate } from "@/lib/access";
import { Card, Muted } from "@/components/dashboard/card";
import { fmtDate } from "@/components/dashboard/format";
import { DUE_COLUMNS, DueBadge, KIND_LABEL, StatusBadge, balances, dueState, fmtMoney, openAmount, todayIstanbul, type Due } from "@/components/dues";

type Membership = { membership_number: string | null; status: string; start_date: string | null; end_date: string | null };

// Open to every signed-in account with a member record, also when the
// membership is suspended, so members can see what they owe.
export default function MembershipPage() {
  return (
    <Gate need="account">
      {(state) =>
        state.access.member_id ? (
          <MyMembership memberId={state.access.member_id} />
        ) : (
          <main className="mx-auto max-w-3xl px-4 sm:px-6 py-16">
            <p className="rounded-xl border border-gbd-line bg-gbd-mist/50 p-6">
              {state.access.is_admin
                ? "Bu, üye kaydı olmayan bir yönetici hesabıdır. Tüm üyeler için Yönetim > Aidatlar sayfasına bakın."
                : `${state.user.email} için üye kaydı bulunamadı. Lütfen GBD ile iletişime geçin.`}
            </p>
          </main>
        )
      }
    </Gate>
  );
}

function MyMembership({ memberId }: { memberId: string }) {
  const [ms, setMs] = useState<Membership | null | undefined>(undefined);
  const [dues, setDues] = useState<Due[] | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("memberships")
      .select("membership_number, status, start_date, end_date")
      .eq("member_id", memberId)
      .order("created_at", { ascending: false })
      .limit(1)
      .then(({ data }) => setMs((data?.[0] as Membership) ?? null));
    supabase
      .from("dues")
      .select(DUE_COLUMNS)
      .eq("member_id", memberId)
      .order("year", { ascending: false })
      .then(({ data }) => setDues((data as Due[]) ?? []));
  }, [memberId]);

  const today = todayIstanbul();
  const owed = dues ? balances(dues) : [];
  const overdue = (dues ?? []).filter((d) => dueState(d, today) === "overdue").length;

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 sm:px-6 py-8">
      <h1 className="text-3xl font-light uppercase text-gbd-navy">
        <span className="font-extrabold">Üyeliğim</span>
      </h1>

      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Üyelik">
          {ms === undefined ? (
            <Muted>Yükleniyor...</Muted>
          ) : ms === null ? (
            <Muted>Henüz üyelik kaydı yok. Lütfen GBD ile iletişime geçin.</Muted>
          ) : (
            <dl className="grid grid-cols-2 gap-y-3 text-sm">
              <dt className="text-gbd-grey">Durum</dt>
              <dd>
                <StatusBadge status={ms.status} />
              </dd>
              <dt className="text-gbd-grey">Üyelik no</dt>
              <dd className="font-semibold">{ms.membership_number ?? "-"}</dd>
              <dt className="text-gbd-grey">Üyelik başlangıcı</dt>
              <dd>{ms.start_date ? fmtDate(ms.start_date) : "-"}</dd>
              {ms.end_date && (
                <>
                  <dt className="text-gbd-grey">Bitiş</dt>
                  <dd>{fmtDate(ms.end_date)}</dd>
                </>
              )}
            </dl>
          )}
        </Card>

        <Card title="Bakiye">
          {!dues ? (
            <Muted>Yükleniyor...</Muted>
          ) : owed.length === 0 ? (
            <div className="text-sm">
              <p className="text-2xl font-bold text-emerald-700">Borcunuz yok</p>
              <p className="mt-1 text-gbd-grey">{dues.length ? "Tüm aidatlar ödendi. Teşekkür ederiz." : "Henüz aidat tahakkuk etmedi."}</p>
            </div>
          ) : (
            <div className="text-sm">
              {owed.map(([cur, amt]) => (
                <p key={cur} className="text-2xl font-bold text-red-700">
                  {fmtMoney(amt, cur)}
                </p>
              ))}
              <p className="mt-1 text-gbd-grey">
                ödenmemiş borç{overdue > 0 && `, ${overdue} kalem gecikmiş`}. Ödeme bilgileri için GBD sekreterliğiyle
                iletişime geçin ve ödemede üyelik numaranızı belirtin.
              </p>
            </div>
          )}
        </Card>
      </div>

      <Card title="Aidatlar ve ödemeler">
        {!dues ? (
          <Muted>Yükleniyor...</Muted>
        ) : dues.length === 0 ? (
          <Muted>Kayıtlı aidat yok.</Muted>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wide text-gbd-grey">
                <tr>
                  <th className="pb-2 pr-3 text-left">Yıl</th>
                  <th className="pb-2 pr-3 text-left">Kalem</th>
                  <th className="pb-2 pr-3 text-left">Son ödeme</th>
                  <th className="pb-2 pr-3 text-right">Tutar</th>
                  <th className="pb-2 pr-3 text-right">Ödenen</th>
                  <th className="pb-2 pr-3 text-right">Kalan</th>
                  <th className="pb-2 text-left">Durum</th>
                </tr>
              </thead>
              <tbody>
                {dues.map((d) => (
                  <tr key={d.id} className="border-t border-gbd-line/70">
                    <td className="py-2 pr-3 font-semibold">{d.year}</td>
                    <td className="py-2 pr-3">
                      {KIND_LABEL[d.kind]}
                      {d.description && <span className="block text-xs text-gbd-grey">{d.description}</span>}
                    </td>
                    <td className="py-2 pr-3">{d.due_date ? fmtDate(d.due_date) : "-"}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{fmtMoney(Number(d.amount), d.currency)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {fmtMoney(Number(d.paid_amount), d.currency)}
                      {d.paid_at && <span className="block text-xs text-gbd-grey">{fmtDate(d.paid_at)}</span>}
                    </td>
                    <td className="py-2 pr-3 text-right font-semibold tabular-nums">{fmtMoney(openAmount(d), d.currency)}</td>
                    <td className="py-2">
                      <DueBadge state={dueState(d, today)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </main>
  );
}
