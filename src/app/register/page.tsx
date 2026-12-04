"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { AuthCard, Field, Message, inputClass, primaryButton } from "@/components/form";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError("Use at least 8 characters for the password.");
    if (password !== repeat) return setError("The two passwords do not match.");
    setBusy(true);
    const { error } = await createClient().auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/portal` },
    });
    setBusy(false);
    if (error) return setError(error.message);
    setSent(true);
  }

  if (sent) {
    return (
      <AuthCard title="Check your e-mail">
        <Message kind="ok">
          We sent a confirmation link to <strong>{email}</strong>. Open it to activate your account.
        </Message>
        <p className="text-sm text-gbd-grey">
          Your account is connected to your member record when the e-mail matches the one GBD has on file.
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Create account">
      <p className="text-sm text-gbd-grey">
        For GBD members. Use the e-mail address GBD has on file for you.
      </p>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="E-mail">
          <input type="email" required autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Password" hint="At least 8 characters.">
          <input type="password" required autoComplete="new-password" value={password}
            onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Repeat password">
          <input type="password" required autoComplete="new-password" value={repeat}
            onChange={(e) => setRepeat(e.target.value)} className={inputClass} />
        </Field>
        {error && <Message kind="error">{error}</Message>}
        <button type="submit" disabled={busy} className={`w-full ${primaryButton}`}>
          {busy ? "Creating..." : "Create account"}
        </button>
      </form>
      <p className="text-sm">
        Already have an account?{" "}
        <Link href="/login" className="text-gbd-blue hover:underline">Sign in</Link>
      </p>
    </AuthCard>
  );
}
