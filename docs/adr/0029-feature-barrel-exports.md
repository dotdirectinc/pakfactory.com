# ADR-029: Feature-folder barrel exports (`index.ts`)

- **Status:** Accepted
- **Date:** 2026-12-18
- **Applies to:** `www`, `admin`, `workspace` (`apps/blog` out of scope for now)
- **Tracking:** [PROD-3379](https://dotdirect.atlassian.net/browse/PROD-3379)
- **Extends:** [ADR-005](0005-component-organization.md) (component organization), [ADR-013](0013-shared-core-vs-feature-composition.md) (feature isolation)

---

## Context

Under ADR-005, each component lives in a 1:1 kebab-case file under `src/components/<feature>/` and external callers import directly from deep file paths (e.g. `@/components/onboarding/profile-setup-form`).

As feature folders grow across `apps/www`, `apps/admin`, and `apps/workspace`, deep file imports expose internal helper components (such as individual form steps) and create noisy multi-line import blocks in route files.

At the same time, careless barrel files in a Next.js App Router codebase cause real build and bundle regressions if they mix `"use client"` and `server-only` modules or pull unrelated features into one entry point.

---

## Decision

Adopt **feature-folder barrel files (`index.ts`)** for UI component folders in `apps/www`, `apps/admin`, and `apps/workspace`, subject to four binding rules:

1. **One `index.ts` per component feature folder.**
   Each folder under `src/components/<feature>/` (and nested sub-feature folders such as `src/components/settings/profile/`) exposes an `index.ts` that re-exports its public components and prop types using named exports:

   ```ts
   export { ProfileSetupForm } from "./profile-setup-form";
   ```

   External callers (routes under `src/app/` and shared shell/layout code) import from the folder barrel (`@/components/onboarding`, `@/components/shell`, `@/components/ui`) rather than deep file paths.

2. **Never mix `"use client"` and `server-only` in the same barrel.**
   Keep barrels strictly on UI component folders whose exports share a compatible Next.js App Router boundary. Do **not** add barrels to `src/lib/api/` or any folder that mixes server-only code with client-imported code.

3. **No cross-feature re-exports (ADR-013).**
   A feature barrel may only re-export symbols defined in its own folder. Never re-export another feature's components through a sibling barrel.

4. **Same-folder imports stay relative.**
   Files inside the same feature folder import each other via relative paths (`./person-step`), never through `./index` or `@/components/<same-feature>`, to prevent circular barrel dependencies.

---

## Consequences

- **Cleaner public surface:** each feature folder explicitly declares what is public vs internal.
- **Shorter route imports:** `page.tsx` and `layout.tsx` import from `@/components/<feature>` without coupling to internal file splits.
- **Safe App Router boundaries:** excluding `src/lib/api/` and forbidding mixed server/client barrels avoids accidental client-bundle bloat and `server-only` build errors.
- **Phased rollout:** `apps/workspace` adopts this immediately; `apps/www` and `apps/admin` follow under [PROD-3379](https://dotdirect.atlassian.net/browse/PROD-3379). `apps/blog` remains on its ADR-008/011 layout for now.
