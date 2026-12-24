import 'server-only';

import {cookies} from 'next/headers';

import {clientIp} from '@/lib/customer-api/client';
import {readSession} from '@/lib/customer-api/session';
import {
    GENERIC_ERROR,
    withoutAttachments,
    readPlatformResponse,
    signBody,
    type PlatformSubmitResult,
} from '@/lib/rfq/platform-request-wire';

/**
 * PLAT-259: the RFQ form's submit to the platform Request API (`POST /api/v1/customer/requests`,
 * Business Services, PLAT-257), instead of pakfactory.com-server `POST /api/request`.
 *
 * Off unless `REQUEST_SUBMIT_TARGET=platform` on this deployment, so every other deployment keeps
 * the old route. Server-only: the two secrets below never reach the browser bundle.
 *
 * Every call carries:
 * - `x-pf-timestamp` / `x-pf-signature`: HMAC-SHA256(REQUEST_SIGNING_SECRET, `${ts}.${body}`), the
 *   same scheme as the old route; the key is the PLAT-255 secret `/pakfactory/<env>/runtime/request-signing`.
 * - `x-pakfactory-customer-server` (CUSTOMER_SERVER_SECRET) and `X-PakFactory-Client-IP`: the
 *   gateway's WAF refuses any Customer route without them (cognito runbook, Customer WAF rules 4–5, 9).
 * - `Authorization: Bearer <Customer access token>` when the buyer is signed in; the platform takes
 *   the user from the token and ignores any `customerId` in the body.
 */

export function platformRequestsEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
    return env.REQUEST_SUBMIT_TARGET === 'platform';
}

const PATH = '/api/v1/customer/requests';

/** The workspace's shared sign-in cookie on the parent domain (PLAT-259 scope 5, 2026-12-22 meeting). */
const WORKSPACE_ACCESS = 'pfws_access';
const WORKSPACE_EXPIRES = 'pfws_expires_at';

type Config = {baseUrl: string; signingSecret: string; serverSecret: string};

function config(env: NodeJS.ProcessEnv = process.env): Config | null {
    const baseUrl = env.CUSTOMER_API_BASE_URL;
    const signingSecret = env.REQUEST_SIGNING_SECRET;
    const serverSecret = env.CUSTOMER_SERVER_SECRET;
    if (!baseUrl || !signingSecret || !serverSecret) return null;
    return {baseUrl: baseUrl.replace(/\/$/, ''), signingSecret, serverSecret};
}

/**
 * The signed-in buyer's Customer access token, if any is still valid: the website's own sign-in
 * first, then the workspace's shared cookie. An expired token is not sent; the buyer submits as a
 * guest rather than losing the form (refreshing happens on page load, never at submit).
 */
export async function customerAccessToken(now = Date.now()): Promise<string | null> {
    try {
        const own = await readSession();
        if (own?.accessToken && !own.expired) return own.accessToken;
        // A website session that exists but has expired is this buyer's: never fall through to a
        // workspace cookie that may belong to someone else. Submit as a guest instead.
        if (own) return null;
        const store = await cookies();
        const shared = store.get(WORKSPACE_ACCESS)?.value;
        const expiresAt = Number(store.get(WORKSPACE_EXPIRES)?.value) || 0;
        if (shared && expiresAt > now + 30_000) return shared;
    } catch (err) {
        console.error('[submitToPlatform] session read failed; submitting as guest', err);
    }
    return null;
}

async function post(cfg: Config, body: string, accessToken: string | null): Promise<Response> {
    const {ts, sig} = signBody(body, cfg.signingSecret);
    return fetch(`${cfg.baseUrl}${PATH}`, {
        method: 'POST',
        headers: {
            'content-type': 'application/json',
            accept: 'application/json',
            'x-pf-timestamp': ts,
            'x-pf-signature': sig,
            'x-pakfactory-customer-server': cfg.serverSecret,
            'X-PakFactory-Client-IP': await clientIp(),
            ...(accessToken ? {authorization: `Bearer ${accessToken}`} : {}),
        },
        body,
        cache: 'no-store',
        signal: AbortSignal.timeout(20_000),
    });
}

/**
 * Sends one submission. `wire` is the website's existing payload (toWireSubmission); the platform
 * validates the same contract. A 401 on a signed-in submit (token refused) is retried once as a
 * guest with the same submissionId: the refused call created nothing.
 */
export async function submitToPlatform(
    wire: Record<string, unknown>,
    accessToken: string | null,
): Promise<PlatformSubmitResult> {
    const cfg = config();
    if (!cfg) {
        console.error(
            '[submitToPlatform] CUSTOMER_API_BASE_URL / REQUEST_SIGNING_SECRET / CUSTOMER_SERVER_SECRET missing; cannot submit.',
        );
        return {ok: false, error: GENERIC_ERROR};
    }
    const {customerId: _ignored, ...rest} = wire;
    const body = JSON.stringify(withoutAttachments(rest));

    let token = accessToken;
    let res: Response;
    try {
        res = await post(cfg, body, token);
        if (res.status === 401 && token) {
            await res.body?.cancel();
            // Error level: a 401 is also what a wrong signing secret or clock skew returns, so a
            // run of these with guest retries failing too means misconfiguration, not expired tokens.
            console.error('[submitToPlatform] 401 with a customer token; retrying as guest (AC 4 not met for this submit)');
            token = null;
            res = await post(cfg, body, null);
            if (res.status === 401) console.error('[submitToPlatform] 401 as guest too: check REQUEST_SIGNING_SECRET and the server clock');
        }
    } catch (err) {
        console.error('[submitToPlatform] transport error', err);
        return {ok: false, error: GENERIC_ERROR};
    }

    const json = (await res.json().catch(() => null)) as unknown;
    return readPlatformResponse(res.status, json, token !== null);
}
