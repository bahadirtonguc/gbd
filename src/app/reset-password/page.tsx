"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AuthCard, Field, Message, inputClass, primaryButton } from "@/components/form";

// Opened from the reset e-mail; the link signs the user in for this one step.
export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError("Şifre en az 8 karakter olmalı.");
    if (password !== repeat) return setError("İki şifre aynı değil.");
    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password });
    setBusy(false);
    if (error) {
      return setError(
        error.message.includes("session") ? "Bu sıfırlama bağlantısının süresi dolmuş. Yeni bir bağlantı isteyin." : error.message,
      );
    }
    router.push("/portal");
  }

  return (
    <AuthCard title="Yeni şifre">
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Yeni şifre" hint="En az 8 karakter.">
          <input type="password" required autoComplete="new-password" value={password}
            onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Şifre (tekrar)">
          <input type="password" required autoComplete="new-password" value={repeat}
            onChange={(e) => setRepeat(e.target.value)} className={inputClass} />
        </Field>
        {error && <Message kind="error">{error}</Message>}
        <button type="submit" disabled={busy} className={`w-full ${primaryButton}`}>
          {busy ? "Kaydediliyor..." : "Şifreyi kaydet"}
        </button>
      </form>
    </AuthCard>
  );
}
