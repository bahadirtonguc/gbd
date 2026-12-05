import { Suspense } from "react";
import { PublicCard } from "./public-card";

// Public digital business card, reached from the member's QR code.
export default function CardPage() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-10">
      <Suspense fallback={<p className="text-center text-gbd-grey">Yükleniyor...</p>}>
        <PublicCard />
      </Suspense>
    </main>
  );
}
