"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Gate, type Access } from "@/lib/access";
import { NewsList, NewsTicker } from "@/components/dashboard/news";
import { FxCard } from "@/components/dashboard/fx-card";
import { IndicesCard } from "@/components/dashboard/indices-card";
import { WorldClocks, useNow } from "@/components/dashboard/clocks";
import { AisMap } from "@/components/dashboard/ais-map";
import { Announcements, UpcomingEvents } from "@/components/dashboard/board";
import { WeatherCard } from "@/components/dashboard/weather-card";
import { DistanceTool } from "@/components/dashboard/distance-tool";
import { WindyMap } from "@/components/dashboard/windy-map";
import { Card } from "@/components/dashboard/card";
import { BunkerCard } from "@/components/dashboard/bunker-board";
import { BirthdayGreeting, BirthdaysCard, useBirthdays } from "@/components/birthday";
import { DUE_COLUMNS, balances, fmtMoney, type Due } from "@/components/dues";
import { ABBREVIATIONS } from "@/lib/reference/abbreviations";
import { SEGMENTS } from "@/lib/reference/vessel-sizes";

export default function DashboardPage() {
  return <Gate need="account">{(state) => <Dashboard access={state.access} />}</Gate>;
}

type Me = { first_name: string; kvkk_consent_at: string | null; is_listed: boolean; photo_path: string | null; bio: string | null };

function greeting(now: number | null) {
  if (!now) return "Hoş geldiniz";
  const h = Number(new Date(now).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", hour12: false }));
  return h < 12 ? "Günaydın" : h < 18 ? "İyi günler" : "İyi akşamlar";
}

function Dashboard({ access }: { access: Access }) {
  const [me, setMe] = useState<Me | null>(null);
  const [dues, setDues] = useState<Due[]>([]);
  const birthdays = useBirthdays();
  const now = useNow();

  useEffect(() => {
    if (!access.member_id) return;
    createClient()
      .from("members")
      .select("first_name, kvkk_consent_at, is_listed, photo_path, bio")
      .eq("id", access.member_id)
      .single()
      .then(({ data }) => setMe(data as Me | null));
    createClient()
      .from("dues")
      .select(DUE_COLUMNS)
      .eq("member_id", access.member_id)
      .then(({ data }) => setDues((data as Due[]) ?? []));
  }, [access.member_id]);
  const owed = balances(dues);

  const isMember = access.is_admin || access.is_active_member;
  const todo: string[] = [];
  if (me && !me.kvkk_consent_at) todo.push("KVKK onayınızı verin");
  if (me && me.kvkk_consent_at && !me.is_listed) todo.push("rehberde görünmeyi seçin");
  if (me && !me.photo_path) todo.push("fotoğraf ekleyin");
  if (me && !me.bio) todo.push("kısa bir özgeçmiş yazın");

  return (
    <>
      <NewsTicker />
      <main className="mx-auto w-full max-w-7xl space-y-6 px-4 sm:px-6 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gbd-blue">
              {now && new Date(now).toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" })}
            </p>
            <h1 className="mt-1 text-3xl font-light uppercase text-gbd-navy">
              {greeting(now)}
              {me ? (
                <>
                  , <span lang="en" className="font-extrabold">{me.first_name}</span>
                </>
              ) : access.is_admin ? (
                <span className="font-extrabold"> GBD yönetimi</span>
              ) : null}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              ...(isMember ? [["/portal/directory", "Üye bul"], ["/portal/companies", "Şirketler"], ["/portal/cv-bank", "CV bankası"]] : []),
              ["/portal/glossary", "Kısaltmalar"],
              ["/portal/ports", "Türk limanları"],
              ["/portal/distances", "Liman mesafeleri"],
              ...(access.member_id ? [["/portal/membership", "Üyeliğim"]] : []),
              ...(access.is_admin ? [["/admin", "Yönetim"]] : []),
            ].map(([href, label]) => (
              <Link key={href} href={href} className="rounded-md border border-gbd-navy px-3 py-2 text-xs font-bold uppercase tracking-wide text-gbd-navy hover:bg-gbd-navy hover:text-white">
                {label}
              </Link>
            ))}
          </div>
        </div>

        <BirthdayGreeting rows={birthdays} />

        {todo.length > 0 && (
          <p className="rounded-lg border-l-4 border-gbd-gold bg-amber-50 px-4 py-3 text-sm">
            Profilinizi tamamlayın: {todo.join(", ")}.{" "}
            <Link href="/portal/profile" className="font-bold text-gbd-navy underline">
              Profilime git
            </Link>
          </p>
        )}

        {owed.length > 0 && (
          <p className="rounded-lg border-l-4 border-red-500 bg-red-50 px-4 py-3 text-sm">
            Ödenmemiş üyelik aidatınız var: <strong>{owed.map(([cur, v]) => fmtMoney(v, cur)).join(" + ")}</strong>.{" "}
            <Link href="/portal/membership" className="font-bold text-gbd-navy underline">
              Ayrıntılar
            </Link>
          </p>
        )}

        {!isMember && (
          <p className="rounded-lg border-l-4 border-gbd-blue bg-gbd-mist px-4 py-3 text-sm">
            Hesabınız henüz bir GBD üye kaydına bağlı değil; bu yüzden üye rehberi, CV bankası, duyurular ve navlun
            endeksleri gizli. GBD kayıtlarındaki e-posta adresinizle hesap oluşturun veya GBD ile iletişime geçin.
          </p>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <AisMap compact height={440} />
          </div>
          {isMember ? <Announcements /> : <QuickReference />}

          <FxCard />
          {isMember ? (
            // The row takes the height of its neighbours; the index list scrolls.
            <div className="relative lg:min-h-[22rem]">
              <div className="h-full lg:absolute lg:inset-0">
                <IndicesCard fill />
              </div>
            </div>
          ) : (
            <QuickReference sizesOnly />
          )}
          <WorldClocks />

          <div className="lg:col-span-2">
            <WindyMap compact height={420} />
          </div>
          <WeatherCard />

          <div className="lg:col-span-2">
            <NewsList limit={10} />
          </div>
          <div className="space-y-6">
            {isMember && <BirthdaysCard rows={birthdays} />}
            {isMember && <UpcomingEvents />}
            {isMember && <BunkerCard />}
            {isMember && <QuickReference />}
          </div>

          <div className="lg:col-span-3">
            <DistanceTool />
          </div>
        </div>
      </main>
    </>
  );
}

// Shortcuts to the reference pages, with a term of the day.
function QuickReference({ sizesOnly = false }: { sizesOnly?: boolean }) {
  const now = useNow();
  const day = now ? Math.floor(now / 86400000) : 0;
  const term = ABBREVIATIONS[day % ABBREVIATIONS.length];
  if (sizesOnly) {
    const dry = SEGMENTS[0].classes.filter((c) => ["Handysize", "Supramax", "Kamsarmax", "Capesize"].includes(c.name));
    const wet = SEGMENTS[1].classes.filter((c) => ["MR (Medium Range)", "Aframax / LR2", "Suezmax", "VLCC"].includes(c.name));
    return (
      <Card title="Gemi boyutları" action={<Link href="/portal/vessel-types" className="text-gbd-blue hover:underline">Tüm sınıflar</Link>}>
        <ul className="space-y-1.5 text-sm">
          {[...dry, ...wet].map((c) => (
            <li key={c.name} className="flex justify-between gap-3 border-b border-gbd-line/70 pb-1">
              <span className="font-semibold text-gbd-navy">{c.name}</span>
              <span className="tabular-nums text-gbd-grey">{(c.min / 1000).toFixed(0)}-{(c.max / 1000).toFixed(0)}k dwt</span>
            </li>
          ))}
        </ul>
      </Card>
    );
  }
  return (
    <Card title="Başvuru">
      {now && (
        <div className="mb-4 rounded-lg bg-gbd-navy p-4 text-white">
          <p className="text-[10px] font-bold uppercase tracking-widest text-gbd-gold">Günün terimi</p>
          <p className="text-xl font-extrabold">{term.abbr}</p>
          <p className="text-sm">{term.meaning}</p>
          {term.note && <p className="mt-1 text-xs text-white/70">{term.note}</p>}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 text-sm">
        {[
          ["/portal/glossary", "Kısaltmalar"],
          ["/portal/vessel-types", "Gemi boyutları"],
          ["/portal/distances", "Liman mesafeleri"],
          ["/portal/weather", "Hava durumu"],
          ["/portal/incoterms", "Incoterms 2020"],
          ["/portal/ais", "Canlı AIS"],
          ["/portal/ports", "Türk limanları"],
          ["/portal/bunkers", "Bunker fiyatları"],
        ].map(([href, label]) => (
          <Link key={href} href={href} className="rounded-md border border-gbd-line px-3 py-2 font-semibold text-gbd-navy hover:border-gbd-blue">
            {label}
          </Link>
        ))}
      </div>
    </Card>
  );
}
