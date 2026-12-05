import { Suspense } from "react";
import { CompanyPage } from "./company-page";

export default function CompanyRoute() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <Suspense fallback={<p className="text-gbd-grey">Yükleniyor...</p>}>
        <CompanyPage />
      </Suspense>
    </main>
  );
}
