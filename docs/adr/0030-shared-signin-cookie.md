# ADR-030: Shared sign-in cookie between the website and the workspace

- **Status:** Accepted
- **Date:** 2026-12-29
- **Applies to:** `www`, `workspace`
- **Tracking:** [PLAT-224](https://dotdirect.atlassian.net/browse/PLAT-224) (spike), [PLAT-225](https://dotdirect.atlassian.net/browse/PLAT-225), [PLAT-223](https://dotdirect.atlassian.net/browse/PLAT-223), [PLAT-304](https://dotdirect.atlassian.net/browse/PLAT-304)
- **Relates to:** PLAT-8, PLAT-118, PLAT-128, PLAT-202, PLAT-214, PLAT-259

---

## Context

Sign-in for a buyer now lives on the Customer Workspace (`apps/workspace`). The website (`apps/www` on the `workspace` branch) still has its own platform sign-in (`pfw_*` cookies) and still opens its own form when a visitor clicks **Sign in**. A buyer who signed in on the workspace is a guest on the website, so they sign in twice and a website request does not attach to their platform user.

The 2026-12-22 Customer Workspace × Platform meeting (Richard C, Alex Pan, Richard Qin) chose how the website learns the buyer is signed in. This ADR records that choice, the two-sign-ins decision, and the refresh path.

Options compared:

1. **Session cookie on the parent domain.** The workspace sets the access cookie on `.pakfactory.com`. The website server reads it and sends it as `Authorization: Bearer`.
2. **Token handoff on redirect.** The workspace puts a token in the return URL. Tokens in URLs leak through logs, history, and Referer.
3. **Session-check endpoint.** The website asks the workspace on every page. That is a cross-origin call and a second source of truth.

## Decision

**A session cookie on the parent domain.** The workspace sets `pfws_access` and `pfws_expires_at` on `.pakfactory.com`, with HttpOnly, Secure, and SameSite=Lax. `pfws_refresh` and `pfws_username` stay on the workspace host. The website server reads the access cookie and sends it as Bearer. The website never holds the refresh token.

The cookie domain is a setting (`WORKSPACE_COOKIE_DOMAIN`). It is `.pakfactory.com` on Dev and left unset on `*.vercel.app` and localhost, because those hosts cannot share a cookie with `pakfactory.com`.

A readable flag cookie with no token (`pfws_signed_in=1`, not HttpOnly) is set on the same parent domain so the website header can paint the signed-in placeholder before `/auth/me` returns. The HttpOnly access cookie is invisible to `document.cookie`.

### Hosts on Dev

| App | Host |
| --- | --- |
| Website | `https://dev.pakfactory.com` |
| Workspace | `https://my.staging.pakfactory.com` |

A `*.vercel.app` host cannot share the cookie, so the signed-in demo needs these hosts.

### What the platform already provides

- Customer API sign-in, refresh, sign-out, and Google.
- Cognito callback and sign-out URLs for `my.staging.pakfactory.com`.
- Request API support for Bearer.
- Website RFQ submit already reads `pfws_access` when the website has no session of its own (pakfactory.com #1068, PLAT-259).

### Two sign-ins

**Every website Sign in goes to the workspace** (PLAT-223). Header Sign in, request-shell Sign in, and intake Sign in open `{workspace}/login?next={current absolute website URL}`. The workspace accepts that return URL only when the host is on the allow-list (PLAT-304). Website `/login` can remain for bookmarks until the `/account` cutover (PLAT-128); header and request Sign in do not use it.

RFQ submit still prefers a live website session (`pfw_*`) when one exists, then the shared workspace cookie. An expired token is never sent at submit.

### Refresh

The website cannot refresh `pfws_access`, because the refresh token stays on the workspace host.

- **Never at RFQ submit.** Refreshing there would lose the form. An expired token submits as a guest.
- **On page load.** When the shared access cookie is expired, the website sends the browser to workspace `/auth/refresh?next={website URL}`. The workspace renews the session and returns to that page.
- **If refresh fails,** the buyer is a guest on the website: the workspace clears the session and sends them back to the website page they came from.

### Sign-out

Sign-out on either side clears the parent-domain cookies (`pfws_access`, `pfws_expires_at`, `pfws_signed_in`). Website sign-out also redirects through workspace sign-out so the host-only refresh cookie is revoked. After that, the website shows **Sign in**.

### Changes in the workspace

- `apps/workspace/src/lib/customer-api/session.ts`: set and clear the access and expiry cookies (and the readable flag) on `WORKSPACE_COOKIE_DOMAIN`. Keep refresh and username host-only.
- `safeNext` accepts an absolute `https` URL only when its host is in `WORKSPACE_ALLOWED_RETURN_HOSTS` (Dev: `dev.pakfactory.com`). Relative workspace paths stay as today. An empty allow-list keeps relative-only behaviour.
- `/auth/refresh` returns a failed website refresh to that website URL as a guest.
- `/auth/sign-out` is the GET used by website sign-out to revoke the workspace refresh token.

### Changes in www

- Header, `/auth/me`, and the RFQ viewer treat a live `pfws_access` as signed in and call `/customer/me` with that token. The request contact step prefills name and email.
- The request layout stops reading Supabase for the viewer.
- Sign in links go to the workspace with `?next=`.
- Page load with an expired shared cookie goes through workspace refresh.
- Sign-out clears `pfw_*` and the parent-domain `pfws_*` cookies, then workspace sign-out.

### Security gate

- Cookie flags: HttpOnly on the tokens, Secure, SameSite=Lax, domain from the setting.
- Refresh token stays on the workspace host only.
- CSRF: SameSite=Lax; state-changing calls stay on the workspace.
- Token lifetime: access cookie max-age matches Cognito `expiresIn`; the website treats a token with under 30 seconds left as expired.
- Allowed return hosts: only the website and workspace hosts for the environment. Any other return link lands on workspace Home. Protocol-relative URLs, backslashes, and control characters stay refused.

## Consequences

- A buyer who signs in on the workspace is signed in on the website without a second form.
- Localhost and `*.vercel.app` keep host-only cookies. The shared-cookie check belongs on the Dev hosts.
- Website `/account` and the remaining `pfw_*` session stay until PLAT-128. They are not the website Sign in path.
- PLAT-214 still owns the platform allow-list and Cognito URLs. For the Dev demo, the workspace env allow-list of `dev.pakfactory.com` is enough to exercise the frontend.
