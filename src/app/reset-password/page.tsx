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
    if (password.length < 8) return setError("Use at least 8 characters for the password.");
    if (password !== repeat) return setError("The two passwords do not match.");
    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password });
    setBusy(false);
    if (error) {
      return setError(
        error.message.includes("session") ? "This reset link has expired. Request a new one." : error.message,
      );
    }
    router.push("/portal");
  }

  return (
    <AuthCard title="New password">
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="New password" hint="At least 8 characters.">
          <input type="password" required autoComplete="new-password" value={password}
            onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Repeat password">
          <input type="password" required autoComplete="new-password" value={repeat}
            onChange={(e) => setRepeat(e.target.value)} className={inputClass} />
        </Field>
        {error && <Message kind="error">{error}</Message>}
        <button type="submit" disabled={busy} className={`w-full ${primaryButton}`}>
          {busy ? "Saving..." : "Save password"}
        </button>
      </form>
    </AuthCard>
  );
}
