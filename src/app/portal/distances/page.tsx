"use client";

import { Gate } from "@/lib/access";
import { DistanceTool } from "@/components/dashboard/distance-tool";
import type { PortHit } from "@/lib/feeds/distance";

// ?from=TRMER&name=Mersin pre-fills the departure port (links from the port map).
function fromQuery(): PortHit | null {
  const p = new URLSearchParams(window.location.search);
  const code = p.get("from");
  if (!code || !/^[A-Z]{5}$/.test(code)) return null;
  return { code, name: p.get("name") ?? code, country: "" };
}

export default function DistancesPage() {
  return (
    <Gate need="account">
      {() => (
        <main className="mx-auto w-full max-w-4xl space-y-4 px-4 sm:px-6 py-8">
          <h1 className="text-3xl font-light uppercase text-gbd-navy">
            Liman <span className="font-extrabold">mesafeleri</span>
          </h1>
          <DistanceTool initialFrom={fromQuery()} />
        </main>
      )}
    </Gate>
  );
}
