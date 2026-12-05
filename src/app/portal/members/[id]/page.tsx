import { Suspense } from "react";
import { MemberProfile } from "./member-profile";

export default function MemberPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <Suspense fallback={<p className="text-gbd-grey">Yükleniyor...</p>}>
        <MemberProfile />
      </Suspense>
    </main>
  );
}
