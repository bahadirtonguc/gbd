"use client";

import { Gate } from "@/lib/access";
import { DistanceTool } from "@/components/dashboard/distance-tool";

export default function DistancesPage() {
  return (
    <Gate need="account">
      {() => (
        <main className="mx-auto w-full max-w-4xl space-y-4 px-6 py-8">
          <h1 className="text-3xl font-light uppercase text-gbd-navy">
            Port <span className="font-extrabold">distances</span>
          </h1>
          <DistanceTool />
        </main>
      )}
    </Gate>
  );
}
