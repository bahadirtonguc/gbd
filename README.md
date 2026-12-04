# GBD Portal

Türk Gemi Brokerleri Derneği web portalı.

Altyapı: Next.js (App Router, TypeScript, Tailwind) + Supabase (proje `tsba-portal`, eu-central-1).

## Geliştirme

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Supabase istemcileri: `src/lib/supabase/client.ts` (tarayıcı) ve `src/lib/supabase/server.ts` (sunucu).
Gizli anahtarları (secret key, service role) asla depoya koymayın.
