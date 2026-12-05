"use client";

import { Gate } from "@/lib/access";
import { PortsMap } from "@/components/dashboard/ports-map";

export default function PortsPage() {
  return (
    <Gate need="account">
      {() => (
        <main className="mx-auto w-full max-w-7xl space-y-4 px-4 sm:px-6 py-8">
          <h1 className="text-3xl font-light uppercase text-gbd-navy">
            Türk <span className="font-extrabold">limanları</span>
          </h1>
          <PortsMap />
        </main>
      )}
    </Gate>
  );
}
