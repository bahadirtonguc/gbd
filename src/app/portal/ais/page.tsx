"use client";

import { Gate } from "@/lib/access";
import { AisMap } from "@/components/dashboard/ais-map";

export default function AisPage() {
  return (
    <Gate need="account">
      {() => (
        <main className="mx-auto w-full max-w-7xl space-y-4 px-4 sm:px-6 py-8">
          <h1 className="text-3xl font-light uppercase text-gbd-navy">
            Canlı <span className="font-extrabold">AIS</span>
          </h1>
          <AisMap height={680} />
        </main>
      )}
    </Gate>
  );
}
