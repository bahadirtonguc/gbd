"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export type Access = {
  is_admin: boolean;
  member_id: string | null;
  is_active_member: boolean;
};

export type AccessState =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "signed-in"; user: User; access: Access };

// Who is signed in, and what they may see. Links a newly confirmed account to
// its member record on the way (see public.link_my_member in the database).
export function useAccess(): AccessState {
  const [state, setState] = useState<AccessState>({ status: "loading" });

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function load() {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        if (!cancelled) setState({ status: "signed-out" });
        return;
      }
      await supabase.rpc("link_my_member");
      const { data: access } = await supabase.rpc("my_access");
      if (!cancelled) {
        setState({
          status: "signed-in",
          user: data.user,
          access: (access as Access) ?? { is_admin: false, member_id: null, is_active_member: false },
        });
      }
    }

    load();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") load();
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  return state;
}

// Wraps a page: shows the right message unless the visitor may see it.
export function Gate({
  need,
  children,
}: {
  need: "account" | "member" | "admin";
  children: (state: Extract<AccessState, { status: "signed-in" }>) => React.ReactNode;
}) {
  const state = useAccess();

  if (state.status === "loading") return <Notice>Yükleniyor...</Notice>;
  if (state.status === "signed-out")
    return (
      <Notice>
        Devam etmek için lütfen{" "}
        <Link href="/login" className="font-semibold text-gbd-blue underline">
          giriş yapın
        </Link>
        .
      </Notice>
    );

  const { access } = state;
  if (need === "admin" && !access.is_admin) return <Notice>Bu sayfa yalnızca GBD yöneticileri içindir.</Notice>;
  if (need === "member" && !access.is_admin && !access.is_active_member) {
    return (
      <Notice>
        {access.member_id ? (
          <>
            Üyeliğiniz aktif değil. Durumunuzu ve aidatlarınızı{" "}
            <Link href="/portal/membership" className="font-semibold text-gbd-blue underline">
              Üyeliğim
            </Link>{" "}
            sayfasında görebilir veya GBD ile iletişime geçebilirsiniz.
          </>
        ) : (
          `${state.user.email} için üye kaydı bulunamadı. GBD kayıtlarındaki e-posta adresinizle hesap oluşturun veya adresinizi güncellemesi için GBD ile iletişime geçin.`
        )}
      </Notice>
    );
  }
  return <>{children(state)}</>;
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16">
      <p className="rounded-xl border border-gbd-line bg-gbd-mist/50 p-6 text-gbd-ink">{children}</p>
    </main>
  );
}
