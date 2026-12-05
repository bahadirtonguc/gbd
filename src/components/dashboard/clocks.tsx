"use client";

import { useSyncExternalStore } from "react";
import { Card } from "./card";

const CITIES: { city: string; tz: string }[] = [
  { city: "Istanbul", tz: "Europe/Istanbul" },
  { city: "London", tz: "Europe/London" },
  { city: "Piraeus", tz: "Europe/Athens" },
  { city: "Geneva", tz: "Europe/Zurich" },
  { city: "Dubai", tz: "Asia/Dubai" },
  { city: "Mumbai", tz: "Asia/Kolkata" },
  { city: "Singapore", tz: "Asia/Singapore" },
  { city: "Shanghai", tz: "Asia/Shanghai" },
  { city: "Tokyo", tz: "Asia/Tokyo" },
  { city: "New York", tz: "America/New_York" },
  { city: "Houston", tz: "America/Chicago" },
];

// The current minute, shared by every clock on the page.
let now = 0;
function subscribe(cb: () => void) {
  const tick = () => {
    now = Math.floor(Date.now() / 30000) * 30000;
    cb();
  };
  tick();
  const id = setInterval(tick, 30000);
  return () => clearInterval(id);
}

export function useNow(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => now || null,
    () => null,
  );
}

export function WorldClocks() {
  const t = useNow();
  return (
    <Card title="Piyasa saatleri" action="Yerel saat">
      <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
        {CITIES.map(({ city, tz }) => {
          const d = t ? new Date(t) : null;
          const time = d?.toLocaleTimeString("tr-TR", { timeZone: tz, hour: "2-digit", minute: "2-digit" });
          const hour = d ? Number(d.toLocaleString("tr-TR", { timeZone: tz, hour: "2-digit", hour12: false })) : null;
          const day = d?.toLocaleDateString("en-GB", { timeZone: tz, weekday: "short" });
          const open = hour !== null && hour >= 9 && hour < 18 && day !== "Sat" && day !== "Sun";
          return (
            <li key={city} className="flex items-center justify-between border-b border-gbd-line/70 pb-1">
              <span className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${open ? "bg-emerald-500" : "bg-gbd-line"}`} title={open ? "Mesai saatinde" : "Kapalı"} />
                {city}
              </span>
              <span className="font-semibold tabular-nums text-gbd-navy">
                {time ?? "--:--"} <span className="text-xs font-normal text-gbd-grey">{day}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
