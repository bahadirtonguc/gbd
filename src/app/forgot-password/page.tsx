"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { AuthCard, Field, Message, inputClass, primaryButton } from "@/components/form";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) return setError(error.message);
    setSent(true);
  }

  return (
    <AuthCard title="Şifre sıfırlama">
      {sent ? (
        <Message kind="ok">
          <strong>{email}</strong> adresine ait bir hesap varsa sıfırlama bağlantısı gönderildi.
        </Message>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="E-posta">
            <input type="email" required autoComplete="email" value={email}
              onChange={(e) => setEmail(e.target.value)} className={inputClass} />
          </Field>
          {error && <Message kind="error">{error}</Message>}
          <button type="submit" disabled={busy} className={`w-full ${primaryButton}`}>
            {busy ? "Gönderiliyor..." : "Sıfırlama bağlantısı gönder"}
          </button>
        </form>
      )}
    </AuthCard>
  );
}
