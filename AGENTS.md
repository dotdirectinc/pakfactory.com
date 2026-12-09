# AGENTS.md — PakFactory monorepo (canonical for AI and humans)

This file is the **single source of truth** for product context, stack constraints, collaboration defaults, and MCP expectations. **Claude Code** and **Cursor** both inherit from it via root [`CLAUDE.md`](./CLAUDE.md) and [`.cursor/rules/`](.cursor/rules/). Do not contradict this document.

## Decision compliance — every tool, same canon

The development tool does not change the rules. Whether you build through **Claude Code, Cursor, or any other assistant**, you work from the **same canon**: this `AGENTS.md` plus the **ADR register at [`docs/adr/`](docs/adr/)** (start at [`docs/adr/README.md`](docs/adr/README.md)).

- **Before implementing any feature or change, read the relevant ADRs.** They are binding and tool-agnostic — they define _how we organize code, name things, place components, and handle the design system_ (e.g. ADR-005 component organization, ADR-006 design tokens).
- **If a task would contradict an ADR, stop and flag it.** Change a decision by writing a new ADR that supersedes the old one — never by diverging in code or in a tool-specific file.
- **Tool files (`CLAUDE.md`, `.cursor/rules/*`, `.cursor/TECH_LEAD.md`) describe only _how to drive that tool_.** They must point here for decisions and never restate or fork them. Two developers on two tools should produce code that looks like it came from one team.

## Identity

- **PakFactory** is a custom packaging company. This monorepo powers the **marketing site** (`apps/www`), **blog** (`apps/blog`), **internal admin** (`apps/admin`), and **Sanity Studio** (`apps/studio`). Structured content lives in **Sanity**; Next.js apps consume shared [`@pakfactory/sanity`](packages/sanity) and [`@pakfactory/ui`](packages/ui).

- **Platform Evolution**: The blog is the **first production stream** — patterns proven here (content ops, SEO/AEO/GEO, CI, previews) set the bar for future streams.

<!-- TODO content owner: expand Academy vision — curriculum goals, audience, relationship to blog and Studio -->

**Academy vision (draft):** PakFactory Academy will pair authoritative packaging education with the same structured-content stack as the marketing site, so lessons stay consistent with live products and capabilities. Replace this paragraph when the Academy narrative is finalized.

## Stack constraints (binding)

| Area                | Choice                                                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Package manager** | **pnpm 9.x** only (`package.json` `packageManager`). Do **not** use npm or yarn for installs or scripts at the repo root. |
| **Runtime**         | Node **≥ 20.19**                                                                                                          |
| **Monorepo**        | Turborepo (`turbo.json`)                                                                                                  |
| **Apps**            | Next.js **16** (App Router), React **19**, Tailwind **4**                                                                 |
| **CMS**             | Sanity **5**, GROQ via `defineQuery`, schemas via `defineType` / `defineField`                                            |
| **Language**        | TypeScript **5**                                                                                                          |

Install from repo root: `pnpm install`. Add a dependency to a workspace: `pnpm add <pkg> --filter @pakfactory/blog` (example).

## Domain rules — not a Shopify storefront

This codebase is **not** Shopify, WooCommerce, or a generic e‑commerce stack.

- **No** shopping carts, checkout flows, or PDP “add to cart” patterns unless explicitly requested by product for a future initiative.
- PakFactory sells **custom packaging** via **quote / RFQ / consultative** flows. Prefer CTAs like “Get a quote”, “Talk to packaging experts”, or links to contact — not cart UX.
- Do **not** assume product catalog schemas map to SKUs, inventory sync, or storefront APIs unless code explicitly implements them.

When Sanity rule files mention Shopify (e.g. legacy templates), treat those sections as **non-authoritative** for this repo unless the task is Shopify integration.

## Repo layout

| Path | Role |
| ------------------------------------ | --------------------------------------------------------- |
| [`apps/www`](apps/www) | Main marketing site — rebuild trunk (dev **3003**, prod start **3000**) |
| [`apps/blog`](apps/blog) | Blog app — Platform Evolution stream #1 (port **3004**) |
| [`apps/admin`](apps/admin) | Internal back office — PROD-2405 (port **4000**); PR base `www-new-release` |
| [`apps/workspace`](apps/workspace) | Buyer workspace app — PLAT-118 / PLAT-120 (port **3005**); PR base `www-new-release` (distinct from pnpm workspace in ADR-019) |
| [`apps/studio`](apps/studio) | Sanity Studio (port **3333**) |
| [`packages/ui`](packages/ui) | **Platform** — shared design-system primitives + tokens |
| [`packages/sanity`](packages/sanity) | **Platform** — schemas helpers, GROQ, CMS contracts |
| [`packages/utilities`](packages/utilities) | **Platform** — general pure helpers (length units, dim axes, external-link) |
| [`packages/seo`](packages/seo) | **Platform** — typed JSON-LD / schema.org generators |
| [`packages/supabase`](packages/supabase) | **Platform** — auth client / server / session |
| [`packages/request`](packages/request) | **Domain** — request / shipping / account types + adapters; country/region lists (`@pakfactory/request/geo`) |
| [`packages/redirects`](packages/redirects) | **Infra** — shared redirect map helpers (blog + www) |
| [`packages/sitemap`](packages/sitemap) | **Infra** — shared sitemap builders |
| [`packages/auth-ui`](packages/features/auth-ui) | **Feature** — shared login / auth shell (www + admin); under `packages/features/` |
| [`packages/brief-builder-ui`](packages/features/brief-builder-ui) | **Feature** — shared request-review UI (www + admin); under `packages/features/` |

Index by role: [`packages/README.md`](packages/README.md). Binding rules: § Workspace packages and [ADR-019](docs/adr/0019-workspace-package-taxonomy.md).

## Workspace packages (binding)

Adopt **Turborepo** (`apps/` = deployables, `packages/` = shared libs) plus **platform vs product**. Full decision: [ADR-019](docs/adr/0019-workspace-package-taxonomy.md).

- **Default new code in the owning app.** Extract to `packages/` only when a **second app** needs it, or the code is clearly platform (tokens, Sanity queries, SEO generators, auth client).
- **One design system:** `@pakfactory/ui` only (ADR-006 / ADR-013). Never grow a second design-system package.
- **Do not recreate `@pakfactory/components`.** Shared UI → `@pakfactory/ui`; pure helpers → `@pakfactory/utilities` (ADR-019).
- **Do not invent alternate package taxonomies.** Feature packages (`*-ui`) only for genuine multi-app composition.
- Prefer promoting props-only cores into `@pakfactory/ui` over new feature packages.

## UI and design system (preserve primitives)

**Component design / build / plan:** read **[`DESIGN.md`](DESIGN.md)** first (composition + token names). Exact values live in [`packages/ui/src/globals.css`](packages/ui/src/globals.css). **React / Next scaffold, RSC, state, memo:** read **[`ENGINEERING.md`](ENGINEERING.md)**. Doc map: [`docs/ai-agent-docs.md`](docs/ai-agent-docs.md).

These rules align with [`.cursor/rules/workspace-instructions.mdc`](.cursor/rules/workspace-instructions.mdc):

- **Do not edit** existing files under `packages/ui/src/components` except when fixing a **confirmed** bug you were asked to fix.
- **CSS cascade (binding):** consume tokens in this order — (1) `@pakfactory/ui/globals.css`, (2) the app’s `globals.css`, (3) component `className`. Do not hardcode sizes or hex in a component when a token already exists. Add a token to the app CSS only when ui does not define it; if a second app needs the same token, move it into `@pakfactory/ui` (ADR-006). Do not change `packages/ui/src/globals.css` as a drive-by for a single feature.
- **Allowed:** add **new** primitive files only when required (e.g. from shadcn CLI) — additive only.
- **Do not change** global shell layout (root `layout.tsx`, global navbar) unless the task explicitly asks for it.
- **Spacing (8pt, binding):** layout and component padding/gaps use an 8px grid (`--spacing-grid-unit` in `@pakfactory/ui/globals.css`, ADR-006). Prefer even Tailwind steps (`gap-2`/`p-2` = 8px, `gap-4` = 16px, `gap-6` = 24px) or `gap-grid-*` / `p-grid-*` (`grid-1` = 8px). `gap-1` / `p-1` (4px) is the only half-step — tight pairs only (label ↔ description, icon ↔ label). Do not use fractional steps that yield 6/10/14px (`gap-1.5`, `gap-2.5`, `py-2.5`, `mt-1.5`, `space-y-1.5`). Form rhythm: label+description in one group (`gap-1`); group → control `gap-2`; between fields in a card `gap-4`.

For `apps/blog`, prefer `@pakfactory/ui` tokens and `className`; do not add blog-local tokens for a one-off feature. If blog and www need the same token, put it in `@pakfactory/ui`.

**Forms (binding):** new forms use **`react-hook-form` + `zod` + `@pakfactory/ui` Form kit** — see [`ENGINEERING.md`](ENGINEERING.md) § Forms & validation. www detail: [`apps/www/CLAUDE.md`](apps/www/CLAUDE.md).

## Sanity and GROQ

- Use **`defineQuery`** for all GROQ strings; colocate reusable queries in `packages/sanity` and import from `@pakfactory/sanity/queries` in apps.
- Schemas: **`defineType`**, **`defineField`**, **`defineArrayMember`**; no hardcoded API tokens — use `process.env` / Studio config.
- After schema changes: extract/deploy as your workflow requires before relying on MCP content tools. See [`.cursor/rules/agent-toolkit.mdc`](.cursor/rules/agent-toolkit.mdc) for the Knowledge Router and MCP content operations.
- For editor-specific GROQ and Studio patterns, use the same file and [Sanity AI best practices](https://www.sanity.io/docs/developer-guides/ai-best-practices).

### Sanity content — agent guardrails (binding)

Editorial documents (posts, pages, singletons, navigation, etc.) live in the **Sanity dataset**, not in git. AI agents (**Cursor, Claude Code, and any in-repo skill**) must treat content writes as **human-only**.

**Agents may:**

- Add or change **schema** in [`apps/studio/schemas/`](apps/studio/schemas/) (fields, section types, validation, groups, previews)
- Wire desk structure, document actions, GROQ in [`packages/sanity/`](packages/sanity/), and front-end rendering
- **Read** Sanity via GROQ, client fetch, or MCP **query** tools for debugging

**Naming (binding — ADR-014):** document type `name`s (`_type`), schema `title`s, and Studio desk labels are all **singular** (`post` / "Post"; camelCase type names; arrays keep natural plural field names like `tags`). Never rename an existing `_type` — that is a content migration, not a rename; plan it as its own ticket. See [`docs/adr/0014-sanity-studio-naming.md`](docs/adr/0014-sanity-studio-naming.md).

**`blogPage` pinned singletons** (`blogHomePage`, `blogTopicsPage`, `blogNotFoundPage`, `blogSearchPage`): `pageRole` is implied by document id; seeds must set explicit `pageRole`. Ops and troubleshooting: [`apps/blog/memory.md`](apps/blog/memory.md) § blogPage singleton — pageRole contract.

**Agents must never:**

- Run seed scripts (`seed-blog-singleton-pages.mjs`, `seed-per-type-settings.mjs`, etc.)
- Use Sanity MCP or `@sanity/client` to **create, patch, replace, delete, or publish** documents
- Mutate editorial content on **any** dataset (`development` or `production`)

**Humans** own document writes: Studio UI, explicit seed runs, approved migrations, and dataset export/import.

When a feature needs example data, document **what humans should seed** in [`apps/blog/memory.md`](apps/blog/memory.md) or the PR — do not execute seeds or patch documents. Refuse requests such as “run a seed script”, “patch `blogHomePage` via MCP”, or “publish this post” unless the user will run the write themselves; agents may only implement schema/code and state the human command.

**Local seed handoff (binding):** when documenting or suggesting a seed/migration command for **local** work, always include explicit flags — never rely on env dataset defaults:

```bash
pnpm <seed-or-task> -- --dataset development --confirm
```

Use `--dataset development` without `--confirm` only when the human should preview a dry run first. Production writes need `--dataset production --confirm --yes-production`. Flag conventions: [`.claude/rules/dataset-script-placement-and-flags.md`](.claude/rules/dataset-script-placement-and-flags.md).

Human workflow (no agent writes): [`apps/blog/memory.md`](apps/blog/memory.md) § Content vs seed workflow.

## MCP defaults (when available)

Use MCP for authoritative, version-aware answers instead of guessing.

1. **Context7** (`user-context7` when configured): **`resolve-library-id`** then **`query-docs`** before stating **library-specific** APIs or deprecations for Next.js, React, Sanity client, Tailwind, etc.
2. **Sanity** (`https://mcp.sanity.io` or configured alias): **read** (query, inspect) and schema deploy — follow [`.cursor/rules/agent-toolkit.mdc`](.cursor/rules/agent-toolkit.mdc). **Do not** use MCP to create, patch, publish, or delete documents (see § Sanity content — agent guardrails).
3. **shadcn** / **shadcn-studio**: registered in [`.cursor/mcp.json`](.cursor/mcp.json) under `shadcn` and `shadcn-studio` — use for CLI/registry workflows per server instructions; do not bypass mandated workflows.
4. **Figma** (`figma` in `.cursor/mcp.json`): design URLs with `fileKey` + `nodeId` for inspection and design-to-code workflows.

Do not put secrets or proprietary source into MCP prompts.

## Blog stream context (AEO / GEO)

The blog prioritizes **AEO** (Answer Engine Optimization) and **GEO** (Generative Engine Optimization):

- **Structured data**: Post pages should expose accurate JSON-LD (**`BlogPosting`** / related types) via **`@pakfactory/seo`** — do not duplicate schema builders in app routes. Complete **Open Graph** / Twitter metadata (see [`apps/blog/CLAUDE.md`](apps/blog/CLAUDE.md)).
- **Content**: Clear headings, factual lead paragraphs, entity-rich copy where appropriate; optional **FAQ** JSON-LD when the page answers concrete questions.

Details and naming conventions: [`apps/blog/CLAUDE.md`](apps/blog/CLAUDE.md).

## Blog 3.0 — implemented dev conventions (Jira)

Shipped prerequisites are documented in **[`docs/blog-3-jira-conventions.md`](docs/blog-3-jira-conventions.md)** (ticket → file mapping). AI and humans must follow these when touching the blog or shared packages:

| Area                                                                                | Rule                                                                                                                                                      |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Package manager** ([PROD-1486](https://dotdirect.atlassian.net/browse/PROD-1486)) | **pnpm 9** only; `workspace:*` for `@pakfactory/*`; ADR-002                                                                                               |
| **JSON-LD** ([PROD-1487](https://dotdirect.atlassian.net/browse/PROD-1487))         | Use **`@pakfactory/seo`** only — see [`packages/seo/CLAUDE.md`](packages/seo/CLAUDE.md)                                                                   |
| **AI IDE config** ([PROD-1516](https://dotdirect.atlassian.net/browse/PROD-1516))   | This file + [`CLAUDE.md`](CLAUDE.md) + [`.cursor/rules/`](.cursor/rules/) + [`.claude/skills/`](.claude/skills/)                                          |
| **Listing robots** ([PROD-1495](https://dotdirect.atlassian.net/browse/PROD-1495))  | `getBlogRobotsDirective` in `apps/blog/src/lib/seo.ts` — unfiltered paginated listings **index, follow** (self-canonical); filtered / odd-`perPage` listings **noindex, follow**; posts **index, follow**                         |
| **Deploy & URLs** ([PROD-1496](https://dotdirect.atlassian.net/browse/PROD-1496))   | App routes are flat (no `app/blog/` folder). `NEXT_PUBLIC_SITE_URL` = **origin only**; public absolute URLs via `absoluteUrl()` + optional `NEXT_PUBLIC_BLOG_BASE_PATH` (production may serve under `/blog`). Detail: [`apps/blog/CLAUDE.md`](apps/blog/CLAUDE.md). Ops: [`apps/blog/memory.md`](apps/blog/memory.md) |

Epic: [PROD-1480 — Blog 3.0 Tech Prerequisites](https://dotdirect.atlassian.net/browse/PROD-1480).

## ADR summary

The full decisions register lives in **[`docs/adr/README.md`](docs/adr/)** — indexed by **decision domain** plus **Applies to** (`all` \| `blog` \| `www` \| `studio` \| `admin`). Read it for any "why was this chosen?" question. Current scaffold practice is summarized in [`ENGINEERING.md`](ENGINEERING.md) (does not replace individual ADRs). Foundational platform decisions that predate the register are summarized below; numbered ADRs link out.

| ADR                                  | Decision                                                                                                                                                                                                                                         | Link                                                                                     |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| **Monorepo orchestration**           | Use **Turborepo** for tasks, caching, and env passthrough across apps and packages.                                                                                                                                                              | _foundational_                                                                           |
| **CMS**                              | **Sanity** as structured content layer with shared package `@pakfactory/sanity`.                                                                                                                                                                 | _foundational_                                                                           |
| **Web framework**                    | **Next.js App Router** for www + blog; server components by default.                                                                                                                                                                             | _foundational_                                                                           |
| **Shared UI**                        | **`@pakfactory/ui`** workspace package for primitives; apps own composition and marketing blocks.                                                                                                                                                | _foundational_                                                                           |
| **Package manager**                  | **pnpm** with `workspace:*` protocol for internal packages; reproducible installs via `pnpm-lock.yaml`.                                                                                                                                          | _foundational_                                                                           |
| **ADR-003 — Redirect strategy**      | 404-triggered cached map + tag-revalidated webhook; auto-create on slug change via a Studio document action. Build-time `redirects()` rejected (needs redeploy); Edge Config + middleware deferred (no hot-path cost vs. always-on middleware).  | [`docs/adr/0003-redirect-strategy.md`](docs/adr/0003-redirect-strategy.md)               |
| **ADR-004 — Media library**          | **`sanity-plugin-media`** for project-scoped library + asset-level alt/caption written onto `sanity.imageAsset`; blog GROQ coalesces per-use over asset-level. Native Media Library (Enterprise / cross-project) is the documented upgrade path. | [`docs/adr/0004-media-library-strategy.md`](docs/adr/0004-media-library-strategy.md)     |
| **ADR-005 — Component organization** | Feature/domain grouping (not Sanity schema); **`app/` is routing-only**, all components in `src/components/<feature>` (+ `common/`) → `@pakfactory/ui`; `src/ = app/ components/ lib/`. Enforced in `apps/blog`; `www` deferred.                 | [`docs/adr/0005-component-organization.md`](docs/adr/0005-component-organization.md)     |
| **ADR-006 — Design system & tokens** | POC dieline system, Geist typography, brand tokens, and **8pt spacing** (`--spacing-grid-unit`) centralized in `@pakfactory/ui/globals.css`; apps import, never define tokens for features. Agent UI guide: [`DESIGN.md`](DESIGN.md). | [`docs/adr/0006-design-system-and-tokens.md`](docs/adr/0006-design-system-and-tokens.md) |
| **ADR-013 — Shared core vs feature composition** | Extract shared UI as controlled, props-only `ui/` primitives; features own data/URL wiring in `modules/` controllers. Never import one feature's component into another, and never fork a feature component — extract the shared core. | [`docs/adr/0013-shared-core-vs-feature-composition.md`](docs/adr/0013-shared-core-vs-feature-composition.md) |
| **ADR-019 — Workspace package taxonomy** | Turborepo apps/packages + platform / domain / infra / feature roles; promotion rules; `@pakfactory/components` retired. | [`docs/adr/0019-workspace-package-taxonomy.md`](docs/adr/0019-workspace-package-taxonomy.md) |

> ADRs 007–012 (component grouping refinements, blog content model, localization, page-builder terminology) and **ADR-014 (Sanity naming — singular types/titles/desk labels; `_type` renames are content migrations)** are listed in the register linked above.

## JIRA defaults (Product / Blog 3.0)

| Item              | Convention                                                                         |
| ----------------- | ---------------------------------------------------------------------------------- |
| **Project key**   | `PROD`                                                                             |
| **Issue prefix**  | `PROD-123`                                                                         |
| **Base branch**   | Blog / studio / live-www hotfixes: `origin/staging`. www rebuild: `origin/www-new-release`. Fetch first; do **not** branch from `main` or an unrelated feature branch. |
| **Branches**      | CI-enforced prefix + slug (see map below). Allowlist: `feat/` `feature/` `features/` `fix/` `bugfix/` `hotfix/` `chore/` — see [`.github/workflows/branch-name-lint.yml`](.github/workflows/branch-name-lint.yml). Prefer `feat/` / `fix/` / `chore/`. Long-lived exceptions: `staging`, `www-new-release`. |
| **PR base**       | Blog / studio / live-www: `staging`. www rebuild: `www-new-release`. Launch only: `www-new-release` → `staging`. Never PR `www-new-release` into `main`. |
| **Commits**       | `PROD-123: summary` or trailer `Refs: PROD-123`                                    |
| **PR titles**     | `[PROD-123] Short description`                                                     |
| **Blog 3.0 epic** | [PROD-1480](https://dotdirect.atlassian.net/browse/PROD-1480) — tech prerequisites |
| **www rebuild**   | Long-lived trunk **`www-new-release`** (see below) — not live `staging` |

### Issue type → branch prefix (binding)

Must match the CI allowlist in [`.github/workflows/branch-name-lint.yml`](.github/workflows/branch-name-lint.yml). Do **not** use `bug/` or `clean-up/` — those fail validation.

| Jira issue type | Branch prefix | Example |
| --------------- | ------------- | ------- |
| Bug | `fix` (or `bugfix`) | `fix/PROD-2007-blog-page-shift` |
| Story, Task, Feature | `feat` (or `feature` / `features`) | `feat/PROD-1957-algolia-search` |
| Technical Debt / ops cleanup | `chore` | `chore/PROD-123-retire-legacy` |
| Urgent production fix | `hotfix` | `hotfix/PROD-123-short-slug` |
| Anything else | `feat` (state the assumption in the handoff comment) | |

### www rebuild trunk (`www-new-release`)

Until the unfinished marketing-site rebuild launches, keep it **off** the live `staging` → `main` path so blog/studio (and the current www) can ship independently.

- **Live path (unchanged):** blog, studio, and current www hotfixes: `feat/…` → `staging` → `main`.
- **Rebuild path:** www rebuild tickets cut from `origin/www-new-release` and PR with `gh pr create --base www-new-release`.
- **Epics** (e.g. [PROD-2362](https://dotdirect.atlassian.net/browse/PROD-2362)) PR into `www-new-release`, not `staging`. One epic at a time on the trunk; when that epic is done, merge it into `www-new-release` and cut the next epic from `www-new-release`. Do not use the epic branch as the site trunk.
- **Sync:** merge `origin/staging` into `www-new-release` regularly using **merge commits** (do not rebase once more than one person uses the branch).
- **Shared packages** (`packages/ui`, `packages/sanity`, lockfile, turbo): land on `staging` first if blog/studio need them; then merge `staging` → `www-new-release` the same day. www-only changes may land on `www-new-release` and ride the launch PR.
- **Launch:** one PR `www-new-release` → `staging`, then the existing auto PR `staging` → `main`. Never open `www-new-release` → `main` ([`enforce-branch-flow.yml`](.github/workflows/enforce-branch-flow.yml) already requires head = `staging`).
- **Vercel:** public **pakfactory.com** production stays on `main` (current www). The non-prod www project **`pakfactory-com`** (team PakFactory's Projects) stays on Production Branch **`main`** so `origin.case-studies.pakfactory.com` is unchanged. QA the rebuild at the stable git-branch alias [pakfactory-com-git-www-new-release-pakfactory-projects-00b54385.vercel.app](https://pakfactory-com-git-www-new-release-pakfactory-projects-00b54385.vercel.app) — not a one-off PR preview. Do **not** change that project's Production Branch to `www-new-release`, and do **not** change any live www project's production branch. [`apps/www/vercel.json`](apps/www/vercel.json) `ignoreCommand` builds on `main`, `staging`, and `www-new-release` (exit 1 = do not skip) so that branch actually deploys — except when everything changed since the last deployment is documentation, which skips the build (all apps share [`scripts/ci/vercel-ignore-build.sh`](scripts/ci/vercel-ignore-build.sh)).
- **Docs-only changes:** use a `docs/…` branch. Documentation = any `*.md`, anything under a `docs/` folder, `.claude/`, `.cursor/` ([`scripts/ci/docs-only.sh`](scripts/ci/docs-only.sh)); `*.mdx` is not docs. The branch-name check fails a `docs/` branch that touches anything else, because its merge would skip the build. Docs that describe a code change still ride in that code's PR.

#### Stakeholder staging — `staging.pakfactory.com` (PROD-2404)

- **URL:** <https://staging.pakfactory.com> — always the latest `www-new-release` build. Share this with stakeholders instead of a per-PR preview URL, which changes on every deploy.
- **How it deploys:** custom domain on the **`pakfactory-com`** Vercel project (team *PakFactory's Projects*) — the same non-prod www project as the git-branch alias above — assigned to the **`www-new-release` git branch**. Every push to that branch redeploys it as a **Preview** deployment, with no manual promotion step; [`apps/www/vercel.json`](apps/www/vercel.json) `ignoreCommand` already whitelists the branch. Confirmed on the PROD-2404 merge: the push produced a `Preview – pakfactory-com` deployment that completed in ~80s and served the new commit.
- **It is a _preview_ deployment on purpose.** Vercel Authentication is included for Preview and is a paid feature for Production, so do not "promote" this domain or point any Production Branch at `www-new-release`.
- **Who has access:** anyone signed in to Vercel holding a seat on the *PakFactory's Projects* team (the `pakfactory-com` project). Signed-out visitors get the Vercel login wall and never see site content. There is **no** app-level login for staging and none is planned.
- **How to request access:** ask Richard Qin for a Vercel team seat. For a stakeholder who should not hold a seat, use Vercel → the www project → Settings → Deployment Protection → **Shareable Link**, time-boxed. Which stakeholders get a seat vs a link is tracked on [PROD-2404](https://dotdirect.atlassian.net/browse/PROD-2404).
- **Never indexable:** [`apps/www/next.config.ts`](apps/www/next.config.ts) sends `X-Robots-Tag: noindex, nofollow` on every non-production response, and [`apps/www/src/app/robots.txt/route.ts`](apps/www/src/app/robots.txt/route.ts) serves a blanket `Disallow: /`. Both sit behind the auth wall today and are deliberate belt-and-braces for the day protection is relaxed (shareable link, automation bypass token) — do not remove them.

### Branch & handoff workflow (binding for agents)

1. Read the Jira issue type → choose a **CI-allowed** prefix. Fetch the right trunk, then cut from it:
   - Blog / studio / live-www: `git fetch origin staging` → `git checkout -b {prefix}/PROD-###-short-slug origin/staging`.
   - www rebuild: `git fetch origin www-new-release` → `git checkout -b {prefix}/PROD-###-short-slug origin/www-new-release`.
2. Implement on that branch.
3. When the story is satisfied: add a **Jira comment** summarizing what shipped and that acceptance criteria are met (branch name, key files/behavior, how to verify).
4. When the user asks to wrap up / ship: push and open a PR (title `[PROD-###] …`). **`--base staging`** for blog / studio / live-www; **`--base www-new-release`** for www rebuild. Do **not** push or open a PR unless the user asked to finish or ship.

Full ticket-to-code mapping: [`docs/blog-3-jira-conventions.md`](docs/blog-3-jira-conventions.md).

## AI verification checklist

After onboarding, open the monorepo in your IDE and run the prompts in [README.md](./README.md) **AI IDE setup** → **Verification prompts**. The assistant should refuse carts/Shopify assumptions, insist on **pnpm**, protect **packages/ui**, follow blog Sanity + schema rules, and **refuse autonomous Sanity document writes** (seeds, MCP patch/publish) on any dataset.
