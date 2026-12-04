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
          Create account
        </Link>
        <Link href="/login" className={button}>
          Members only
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
      {(access.is_active_member || access.is_admin) && (
        <Link href="/portal" className={link}>
          Dashboard
        </Link>
      )}
      {access.member_id && (
        <Link href="/portal/profile" className={link}>
          My profile
        </Link>
      )}
      {access.is_admin && (
        <Link href="/admin" className={link}>
          Admin
        </Link>
      )}
      <button onClick={signOut} className={button}>
        Sign out
      </button>
    </>
  );
}
