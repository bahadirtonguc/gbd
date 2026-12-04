"use client";

import { Gate } from "@/lib/access";
import { WindyMap } from "@/components/dashboard/windy-map";
import { WeatherCard } from "@/components/dashboard/weather-card";

export default function WeatherPage() {
  return (
    <Gate need="account">
      {() => (
        <main className="mx-auto w-full max-w-7xl space-y-6 px-6 py-8">
          <h1 className="text-3xl font-light uppercase text-gbd-navy">
            Weather <span className="font-extrabold">&amp; sea state</span>
          </h1>
          <WindyMap height={640} />
          <WeatherCard />
        </main>
      )}
    </Gate>
  );
}
