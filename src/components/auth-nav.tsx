"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAccess } from "@/lib/access";
import { createClient } from "@/lib/supabase/client";

const link = "text-gbd-ink hover:text-gbd-blue";
const button = "rounded-md bg-gbd-navy px-4 py-2 uppercase tracking-wide text-white hover:bg-gbd-navy-dark";

export function AuthNav() {
  const state = useAccess();
  const router = useRouter();

  if (state.status === "loading") return null;

  if (state.status === "signed-out") {
    return (
      <>
        <Link href="/register" className={link}>
          Hesap oluştur
        </Link>
        <Link href="/login" className={button}>
          Üye girişi
        </Link>
      </>
    );
  }

  const { access } = state;
  async function signOut() {
    await createClient().auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <Link href="/portal" className={link}>
        Ana sayfa
      </Link>
      {access.member_id && (
        <Link href="/portal/profile" className={link}>
          Profilim
        </Link>
      )}
      {access.is_admin && (
        <Link href="/admin" className={link}>
          Yönetim
        </Link>
      )}
      <button onClick={signOut} className={button}>
        Çıkış
      </button>
    </>
  );
}
