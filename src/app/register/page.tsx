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
    if (password.length < 8) return setError("Şifre en az 8 karakter olmalı.");
    if (password !== repeat) return setError("İki şifre aynı değil.");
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
      <AuthCard title="E-postanızı kontrol edin">
        <Message kind="ok">
          <strong>{email}</strong> adresine bir doğrulama bağlantısı gönderdik. Hesabınızı etkinleştirmek için bağlantıyı açın.
        </Message>
        <p className="text-sm text-gbd-grey">
          E-posta adresiniz GBD kayıtlarındakiyle aynıysa hesabınız üye kaydınıza otomatik bağlanır.
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Hesap oluştur">
      <p className="text-sm text-gbd-grey">
        GBD üyeleri için. GBD kayıtlarındaki e-posta adresinizi kullanın.
      </p>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="E-posta">
          <input type="email" required autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Şifre" hint="En az 8 karakter.">
          <input type="password" required autoComplete="new-password" value={password}
            onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Şifre (tekrar)">
          <input type="password" required autoComplete="new-password" value={repeat}
            onChange={(e) => setRepeat(e.target.value)} className={inputClass} />
        </Field>
        {error && <Message kind="error">{error}</Message>}
        <button type="submit" disabled={busy} className={`w-full ${primaryButton}`}>
          {busy ? "Oluşturuluyor..." : "Hesap oluştur"}
        </button>
      </form>
      <p className="text-sm">
        Hesabınız var mı?{" "}
        <Link href="/login" className="text-gbd-blue hover:underline">Giriş yapın</Link>
      </p>
    </AuthCard>
  );
}
