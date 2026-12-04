"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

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
    const { error } = await createClient().auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.push("/admin/import");
    router.refresh();
  }

  return (
    <main className="flex flex-1 items-center justify-center bg-gbd-mist/40 px-6 py-16">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-xl border border-gbd-line bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold uppercase tracking-wide text-gbd-navy">Sign in</h1>
        <label className="block">
          <span className="text-sm text-gbd-grey">E-mail</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-md border border-gbd-line bg-white px-3 py-2 focus:border-gbd-blue focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm text-gbd-grey">Password</span>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-gbd-line bg-white px-3 py-2 focus:border-gbd-blue focus:outline-none"
          />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-md bg-gbd-navy px-4 py-2 font-semibold uppercase tracking-wide text-white hover:bg-gbd-navy-dark disabled:opacity-50"
        >
          {busy ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}
