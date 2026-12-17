# apps/workspace — PakFactory Customer Workspace

Buyer-facing portal app (`@pakfactory/workspace`) under epic [PLAT-118](https://dotdirect.atlassian.net/browse/PLAT-118). Inherits root [`AGENTS.md`](../../AGENTS.md), [`ENGINEERING.md`](../../ENGINEERING.md), and [`DESIGN.md`](../../DESIGN.md).

## Stack & boundaries

- **Next.js 16** (App Router), **React 19**, **Tailwind 4**, **TypeScript strict**, port **3005**. PR base: `www-new-release`.
- **No Supabase:** `apps/workspace` must never depend on or import `@supabase/*` or `@pakfactory/supabase` (enforced by root [`eslint.config.mjs`](../../eslint.config.mjs)).
- **Auth & Data seams:** the platform Customer API in Business Services signs buyers in on the Cognito Customer pool (`src/lib/auth/`, PLAT-122) and serves their data (`src/lib/api/`, PLAT-124 / PLAT-127). Only server code calls it (`src/lib/customer-api/`, `server-only`); tokens live in HttpOnly cookies. Set `CUSTOMER_API_BASE_URL` and `CUSTOMER_SERVER_SECRET` (see `.env.example`).
- **Sign-in:** `(auth)` routes (`/login`, `/sign-up`, `/verify`, `/forgot-password`, `/reset-password`) use `@pakfactory/auth-ui`. `src/proxy.ts` sends visitors with no session cookie to `/login`; every `(workspace)` page checks `/customer/me` and follows its status (profile first when `PROFILE_REQUIRED`).
- **Still mocked:** requests (`src/lib/api/requests.ts`), and the profile's industry, addresses and marketing preference (in memory per buyer; reset on restart). *Got it* on the linked-company banner has no endpoint: an HttpOnly cookie remembers it per buyer and company (`src/lib/api/account.ts`). UI components never call `fetch()` or Cognito SDKs directly — they call typed functions in `src/lib/api/` and `src/lib/auth/` so `mock` ↔ live is a single adapter swap.
- **Indexing:** every deployment sends `X-Robots-Tag: noindex, nofollow` and `robots: { index: false, follow: false }`, unless it is a Vercel production deployment with `WORKSPACE_INDEXABLE=true`. The demo host (`pakfactory-com-workspace.vercel.app`) is its project's production deployment and leaves the setting unset, so it stays out of search. Set it only when the workspace launches on its real domain.

## Directory layout (ADR-005 / ADR-013 / ADR-019)

`src/` contains **only** `app/`, `components/`, and `lib/`.

```text
apps/workspace/src/
├── app/                         # Routing ONLY (page, layout, route, loading, error, not-found)
│   ├── (workspace)/             # Authenticated buyer routes
│   │   ├── layout.tsx           # WorkspaceShell (+ auth gate in PLAT-122)
│   │   ├── page.tsx             # / (Home): greeting, company banner and "Start a request"
│   │   ├── requests/            # /requests, /requests/[id]
│   │   └── settings/            # /settings -> /settings/profile
│   │       ├── layout.tsx       # SettingsNav wrapping tab children
│   │       ├── page.tsx         # Redirects to /settings/profile
│   │       └── profile/page.tsx
│   ├── health/route.ts          # GET /health -> 200 ok
│   ├── layout.tsx               # Root layout (Geist, globals.css, non-prod noindex)
│   ├── loading.tsx              # App-level loading boundary
│   ├── error.tsx                # App-level error boundary
│   └── not-found.tsx            # App-level 404 boundary
├── components/
│   ├── shell/                   # App chrome (WorkspaceShell, top nav)
│   ├── ui/                      # App-local props-only shared UI (e.g. EmptyState)
│   ├── home/                    # Feature: Home (company banner)
│   ├── requests/                # Feature: requests list & detail
│   └── settings/                # Feature: Settings chrome + nested sub-features
│       ├── settings-nav.tsx
│       ├── settings-section.tsx
│       └── profile/             # Profile sections & dialogs live under settings/
└── lib/
    ├── account/                 # The buyer's linked company: types, rules, "Got it" action
    ├── api/                     # Typed Business Services client + mock adapters
    ├── copy/                    # Feature copy modules (home.ts, requests.ts, settings.ts)
    ├── observability/           # PLAT-139: x-request-id, JSON log lines, browser error reports
    ├── settings/                # Zod schemas for settings/profile forms
    └── workspace/               # Route registry (routes.ts), env helpers (env.ts)
```

## 3-tier UI pyramid

1. **`@pakfactory/ui`:** shared design-system primitives and tokens. Do not edit existing primitives for a single workspace feature.
2. **`src/components/shell/` & `src/components/ui/`:** portal chrome and props-only shared pieces (no data fetching or router coupling). Promote to `@pakfactory/ui` only when a second app needs it ([ADR-019](../../docs/adr/0019-workspace-package-taxonomy.md)).
3. **`src/components/<feature>/`:** vertical feature slices. **Never import across sibling features** ([ADR-013](../../docs/adr/0013-shared-core-vs-feature-composition.md)). Sub-features nest inside their parent feature (e.g. `components/settings/profile/`).

## Frontend developer conventions

- **Shells:**
  - Signed-out (`(auth)`): `AuthSplitLayout` (`@pakfactory/auth-ui`).
  - Blocking account gates (`PROFILE_REQUIRED`, `REGISTRATION_INCOMPLETE`): `OnboardingShell` (`src/components/shell/onboarding-shell.tsx`) — centered, no sidebar, always includes `Sign out`.
  - Authenticated workspace (`SH1`–`SH5`): `WorkspaceShell` (`src/components/shell/workspace-shell.tsx`) — left nav, account menu, command bar, announcement bar, and future `SH5` in-app coach marks.
  - Detail pages (`R1`): compose inside `WorkspaceShell`, never replace it.
- **RSC-first:** Server Components by default (`page.tsx` fetches via `src/lib/api/`); add `'use client'` only at interactive leaves (forms, dialogs, nav active state).
- **State hierarchy:** URL `searchParams` → local `useState` → rare feature Context. No global client state library.
- **Forms:** every workspace form uses a `zod` schema in `src/lib/<feature>/` (composing shared fields from `src/lib/forms/fields.ts` when applicable) + `useZodForm` (`src/lib/forms/use-zod-form.ts`) + `@pakfactory/ui` Form kit. Server actions parse the same schema before calling the API.
- **Styling:** `@pakfactory/ui` tokens and 8pt spacing (`gap-2`, `gap-4`, `gap-6`; `gap-1` for tight pairs only).
- **Dates:** format via `@pakfactory/utilities/date-time` or `<LocalTime>` from `@pakfactory/ui/components/local-time`.
- **Naming (ADR-005 D5):** 1:1 kebab-case file to PascalCase export (`request-list.tsx` ↔ `RequestList`).

## Local dev & verification

```bash
pnpm dev:workspace                            # http://localhost:3005
pnpm --filter @pakfactory/workspace lint
pnpm --filter @pakfactory/workspace typecheck
pnpm --filter @pakfactory/workspace build
```
