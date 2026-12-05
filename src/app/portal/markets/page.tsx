"use client";

import { Gate } from "@/lib/access";
import { FxCard } from "@/components/dashboard/fx-card";
import { IndicesCard } from "@/components/dashboard/indices-card";
import { NewsList } from "@/components/dashboard/news";
import { WeatherCard } from "@/components/dashboard/weather-card";
import { WorldClocks } from "@/components/dashboard/clocks";

export default function MarketsPage() {
  return (
    <Gate need="account">
      {() => (
        <main className="mx-auto w-full max-w-7xl space-y-6 px-4 sm:px-6 py-8">
          <h1 className="text-3xl font-light uppercase text-gbd-navy">
            Piyasalar <span className="font-extrabold">ve haberler</span>
          </h1>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6">
              <IndicesCard />
              <FxCard full />
              <WorldClocks />
            </div>
            <div className="space-y-6 lg:col-span-2">
              <NewsList limit={60} />
              <WeatherCard />
            </div>
          </div>
        </main>
      )}
    </Gate>
  );
}
