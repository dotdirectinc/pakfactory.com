# apps/workspace — Customer Workspace

The signed-in app for PakFactory customers (Epic PLAT-118). It talks to the platform
Business API (`/api/v1/customer/*`), never to Supabase or Aurora directly.

## Layout (ADR-005, ADR-011)

- `src/app/` is routing only: `page.tsx`, `layout.tsx`, route handlers.
- Feature UI in `src/components/<feature>/`, feature logic in `src/lib/<feature>/`.
- Shared primitives come from `@pakfactory/ui`; no second design system.

## Rules

- No `@supabase/*` or `@pakfactory/supabase` dependency.
- Only server code (server actions, route handlers) calls the Business API. Tokens live in
  HttpOnly cookies; the browser never sees a token or the Customer server secret.
- Every page is `noindex` (header in `next.config.ts`, metadata in `layout.tsx`, `/robots.txt`).
- `/health` returns `{"status":"ok"}` with no upstream calls.

## Run

`pnpm dev:workspace` → http://localhost:4100 (`PORT` overrides).
