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

export default function DashboardPage() {
  return <Gate need="member">{(state) => <Dashboard access={state.access} />}</Gate>;
}

type Me = { first_name: string; kvkk_consent_at: string | null; is_listed: boolean; photo_path: string | null; bio: string | null };

function greeting(now: number | null) {
  if (!now) return "Welcome";
  const h = Number(new Date(now).toLocaleString("en-GB", { timeZone: "Europe/Istanbul", hour: "2-digit", hour12: false }));
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function Dashboard({ access }: { access: Access }) {
  const [me, setMe] = useState<Me | null>(null);
  const now = useNow();

  useEffect(() => {
    if (!access.member_id) return;
    createClient()
      .from("members")
      .select("first_name, kvkk_consent_at, is_listed, photo_path, bio")
      .eq("id", access.member_id)
      .single()
      .then(({ data }) => setMe(data as Me | null));
  }, [access.member_id]);

  const todo: string[] = [];
  if (me && !me.kvkk_consent_at) todo.push("give your KVKK consent");
  if (me && me.kvkk_consent_at && !me.is_listed) todo.push("choose to appear in the directory");
  if (me && !me.photo_path) todo.push("add a photo");
  if (me && !me.bio) todo.push("write a short bio");

  return (
    <>
      <NewsTicker />
      <main className="mx-auto w-full max-w-7xl space-y-6 px-6 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gbd-blue">
              {now && new Date(now).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" })}
            </p>
            <h1 className="mt-1 text-3xl font-light uppercase text-gbd-navy">
              {greeting(now)}
              {me ? (
                <>
                  , <span className="font-extrabold">{me.first_name}</span>
                </>
              ) : access.is_admin ? (
                <span className="font-extrabold"> GBD admin</span>
              ) : null}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              ["/portal/directory", "Find a member"],
              ["/portal/cv-bank", "CV bank"],
              ["/portal/distances", "Port distances"],
              ...(access.is_admin ? [["/admin", "Admin"]] : []),
            ].map(([href, label]) => (
              <Link key={href} href={href} className="rounded-md border border-gbd-navy px-3 py-2 text-xs font-bold uppercase tracking-wide text-gbd-navy hover:bg-gbd-navy hover:text-white">
                {label}
              </Link>
            ))}
          </div>
        </div>

        {todo.length > 0 && (
          <p className="rounded-lg border-l-4 border-gbd-gold bg-amber-50 px-4 py-3 text-sm">
            Complete your profile: {todo.join(", ")}.{" "}
            <Link href="/portal/profile" className="font-bold text-gbd-navy underline">
              Go to my profile
            </Link>
          </p>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <AisMap compact height={430} />
          </div>
          <Announcements />

          <FxCard />
          <IndicesCard />
          <WorldClocks />

          <div className="lg:col-span-2">
            <NewsList limit={10} />
          </div>
          <div className="space-y-6">
            <UpcomingEvents />
            <DistanceTool compact />
          </div>

          <div className="lg:col-span-3">
            <WeatherCard />
          </div>
        </div>
      </main>
    </>
  );
}
