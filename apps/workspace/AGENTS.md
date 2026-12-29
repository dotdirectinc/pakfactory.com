# apps/workspace — PakFactory Customer Workspace

Buyer-facing portal app (`@pakfactory/workspace`) under epic [PLAT-118](https://dotdirect.atlassian.net/browse/PLAT-118). Inherits root [`AGENTS.md`](../../AGENTS.md), [`ENGINEERING.md`](../../ENGINEERING.md), and [`DESIGN.md`](../../DESIGN.md).

## Stack & boundaries

- **Next.js 16** (App Router), **React 19**, **Tailwind 4**, **TypeScript strict**, port **3005**. PR base: `workspace`.
- **No Supabase:** `apps/workspace` must never depend on or import `@supabase/*` or `@pakfactory/supabase` (enforced by root [`eslint.config.mjs`](../../eslint.config.mjs)).
- **Auth & Data seams:** the platform Customer API in Business Services signs buyers in on the Cognito Customer pool (`src/lib/auth/`, PLAT-122) and serves their data (`src/lib/api/`, PLAT-124 / PLAT-127). Only server code calls it (`src/lib/customer-api/`, `server-only`); tokens live in HttpOnly cookies. Set `CUSTOMER_API_BASE_URL` and `CUSTOMER_SERVER_SECRET` (see `.env.example`).
- **Sign-in:** `(auth)` routes (`/login`, `/sign-up`, `/verify`, `/forgot-password`, `/reset-password`) use `@pakfactory/auth-ui`. `src/proxy.ts` sends visitors with no session cookie to `/login`; every `(workspace)` page checks `/customer/me` and, when status is `PROFILE_REQUIRED` or `REGISTRATION_INCOMPLETE`, shows the set-up screen in place on the same URL (PLAT-219), so the deep link is kept. Old `/onboarding?next=` links redirect to `next`.
- **Account linking (PLAT-332, API in PLAT-331):** when Google sign-in or a confirmed email sign-up hits `account_exists` and the API returns a `linkToken`, the Workspace calls `link/start` (a code is emailed to the existing account), keeps the token in the HttpOnly `pfws_account_link` cookie scoped to `/link-account`, and shows `/link-account`; the right code adds the new sign-in method and signs the buyer in (`src/lib/auth/account-link*.ts`). After Google, the buyer gets there through Cognito's logout and the `link_account` notice in `proxy.ts`. Without a `linkToken` (before PLAT-331 ships) the old `account_exists` messages are unchanged.
- **Still mocked:** requests (`src/lib/api/requests.ts`), and the profile's industry, addresses and marketing preference (in memory per buyer; reset on restart). *Got it* on the linked-company banner is saved by the API once `/customer/me` returns `preferences` (PLAT-307); until then an HttpOnly cookie remembers it per buyer and company (`src/lib/api/account.ts`, rule `linkSeenFrom`). UI components never call `fetch()` or Cognito SDKs directly — they call typed functions in `src/lib/api/` and `src/lib/auth/` so `mock` ↔ live is a single adapter swap.
- **Company step in set-up (PLAT-215, mock):** the set-up form asks for the company, then *join* or *create*, only when `NODE_ENV=development` (`isCompanyStepEnabled` in `src/lib/api/company.ts`). The Organization API does not exist yet, so requests live in memory and nothing is sent. Production shows the person step only. An email at `pakfactory.com` or `example.org` has an example match; any other has none.
- **Indexing:** every deployment sends `X-Robots-Tag: noindex, nofollow` and `robots: { index: false, follow: false }`, unless it is a Vercel production deployment with `WORKSPACE_INDEXABLE=true`. The demo host (`pakfactory-com-workspace.vercel.app`) is its project's production deployment and leaves the setting unset, so it stays out of search. Set it only when the workspace launches on its real domain.

## Directory layout (ADR-005 / ADR-013 / ADR-019)

`src/` contains **only** `app/`, `components/`, and `lib/`.

```text
apps/workspace/src/
├── app/                         # Routing ONLY (page, layout, route, loading, error, not-found)
│   ├── (auth)/                  # Signed-out: /login, /sign-up, …
│   ├── (workspace)/             # Authenticated buyer routes
│   │   ├── layout.tsx           # WorkspaceShell; or the set-up screen in place when status requires it
│   │   ├── page.tsx             # / (Home): greeting, company banner and "Start a request"
│   │   ├── requests/            # /requests, /requests/[id]
│   │   └── settings/            # /settings -> /settings/profile
│   │       ├── layout.tsx       # Settings page heading wrapping tab children
│   │       ├── page.tsx         # Redirects to /settings/profile
│   │       └── profile/page.tsx
│   ├── onboarding/page.tsx      # Old /onboarding?next= links: redirects to next
│   ├── health/route.ts          # GET /health -> 200 ok
│   ├── layout.tsx               # Root layout (Geist, globals.css, non-prod noindex)
│   ├── loading.tsx              # App-level loading boundary
│   ├── error.tsx                # App-level error boundary
│   └── not-found.tsx            # App-level 404 boundary
├── components/
│   ├── shell/                   # App chrome (WorkspaceShell, OnboardingShell, Sidebar, SettingsSidebar, AccountMenu, nav)
│   ├── search/                  # Command bar (SearchProvider, SearchDialog)
│   ├── ui/                      # App-local props-only shared UI (e.g. EmptyState)
│   ├── home/                    # Feature: Home (company banner)
│   ├── onboarding/              # Feature: set-up steps
│   │   ├── onboarding-flow.tsx     # Controller: step state + shell
│   │   ├── person-step.tsx         # Step 1
│   │   └── company-step.tsx        # Step 2
│   ├── requests/                # Feature: requests list & detail
│   └── settings/                # Feature: Settings chrome + nested sub-features
│       ├── settings-section.tsx
│       └── profile/             # Profile page sections: ProfileView, CompanyCard, SignInMethods
└── lib/
    ├── account/                 # The buyer's linked company: types, rules, "Got it" action
    ├── api/                     # Typed Business Services client + mock adapters
    ├── copy/                    # Feature copy modules (home.ts, requests.ts, settings.ts)
    ├── onboarding/              # Schema + server actions for the set-up form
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
  - Blocking set-up: `OnboardingShell` (`src/components/shell/onboarding-shell.tsx`) — centered, no sidebar, always includes `Sign out`. `(workspace)/layout` renders it in place of `WorkspaceShell` when status requires it; there is no separate route.
  - Authenticated workspace (`SH1`–`SH5`): `WorkspaceShell` (`src/components/shell/workspace-shell.tsx`) — left nav, account menu, command bar, announcement bar, and future `SH5` in-app coach marks.
  - Detail pages (`R1`): compose inside `WorkspaceShell`, never replace it.
- **RSC-first:** Server Components by default (`page.tsx` fetches via `src/lib/api/`); add `'use client'` only at interactive leaves (forms, dialogs, nav active state).
- **State hierarchy:** URL `searchParams` → local `useState` → rare feature Context. No global client state library.
- **Forms:** every workspace form uses a `zod` schema in `src/lib/<feature>/` (composing shared fields from `src/lib/forms/fields.ts` when applicable) + `useZodForm` (`src/lib/forms/use-zod-form.ts`) + `@pakfactory/ui` Form kit. Server actions parse the same schema before calling the API.
- **Styling:** `@pakfactory/ui` tokens and 8pt spacing (`gap-2`, `gap-4`, `gap-6`; `gap-1` for tight pairs only).
- **Dates:** format via `@pakfactory/utilities/date-time` or `<LocalTime>` from `@pakfactory/ui/components/local-time`.
- **Naming (ADR-005 D5):** 1:1 kebab-case file to PascalCase export (`request-list.tsx` ↔ `RequestList`). No `workspace-` / `Workspace` prefix on components inside this app (`Sidebar`, `SearchDialog`); the one exception is `WorkspaceShell`, the pair of `OnboardingShell`.
- **Barrels ([ADR-029](../../docs/adr/0029-feature-barrel-exports.md)):** each folder under `src/components/<feature>/` exposes an `index.ts` barrel for its public exports. External callers import from `@/components/<feature>`; same-folder imports stay relative (`./foo`). Never mix `"use client"` and `server-only` in a barrel, and do not barrel `src/lib/api/`.

## Local preview — set-up form

To see the set-up form while signed in as a buyer who is past `PROFILE_REQUIRED`, set in `apps/workspace/.env.local`:

```env
WORKSPACE_LOCAL_ONBOARDING=form
```

Active only when `NODE_ENV=development`, the flag is exactly `form`, and `VERCEL_ENV` is not `production`. Restart `pnpm dev:workspace`, then open http://localhost:3005 (every workspace route shows the form in place). The session and Customer API stay real. Remove the line and restart to return to Home and Requests. Logic: [`src/lib/auth/dev-bypass.ts`](src/lib/auth/dev-bypass.ts).

## Local debug — API responses

Customer API calls run on the server, so the browser Network tab never shows their responses. To print each one in the dev terminal, set in `apps/workspace/.env.local`:

```env
WORKSPACE_DEBUG_API=1
```

Restart `pnpm dev:workspace`. Every call through `customerApi()` prints `[api] <METHOD> <path> -> <status>` and the JSON body in that terminal; tokens, passwords and codes show as `[REDACTED]`. Active only when `NODE_ENV=development`, the flag is exactly `1`, and `VERCEL_ENV` is not `production`. Remove the line and restart to turn it off. Logic: [`src/lib/observability/dev-api-log.ts`](src/lib/observability/dev-api-log.ts).

## Local dev & verification

```bash
pnpm dev:workspace                            # http://localhost:3005
pnpm --filter @pakfactory/workspace lint
pnpm --filter @pakfactory/workspace typecheck
pnpm --filter @pakfactory/workspace build
```

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
