"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AuthCard, Field, Message, inputClass, primaryButton } from "@/components/form";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setBusy(false);
      setError(
        error.message === "Email not confirmed"
          ? "Please confirm your e-mail first: open the link we sent you."
          : "E-mail or password is incorrect.",
      );
      return;
    }
    await supabase.rpc("link_my_member");
    const { data: access } = await supabase.rpc("my_access");
    const onlyAdmin = access?.is_admin && !access?.member_id;
    router.push(onlyAdmin ? "/admin" : "/portal");
    router.refresh();
  }

  return (
    <AuthCard title="Members only">
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="E-mail">
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Password">
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </Field>
        {error && <Message kind="error">{error}</Message>}
        <button type="submit" disabled={busy} className={`w-full ${primaryButton}`}>
          {busy ? "Signing in..." : "Sign in"}
        </button>
      </form>
      <div className="flex justify-between text-sm">
        <Link href="/forgot-password" className="text-gbd-blue hover:underline">
          Forgot password?
        </Link>
        <Link href="/register" className="text-gbd-blue hover:underline">
          Create account
        </Link>
      </div>
    </AuthCard>
  );
}
