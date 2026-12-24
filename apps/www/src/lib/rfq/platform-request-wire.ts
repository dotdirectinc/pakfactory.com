import {createHmac} from 'node:crypto';

/**
 * PLAT-259: the pure half of the platform submit (signing, reading the answer), kept free of
 * `server-only` and Next request APIs so it can be unit-tested. Used only by platform-request.ts.
 */

export const GENERIC_ERROR =
    'Something went wrong submitting your request. Please try again in a moment.';

export type PlatformSubmitResult =
    | {ok: true; ref: string; signedIn: boolean}
    | {ok: false; error: string};

/** x-pf-signature: hex( HMAC-SHA256( secret, `${timestamp}.${body}` ) ), over the exact bytes sent. */
export function signBody(body: string, secret: string, now = Date.now()) {
    const ts = Math.floor(now / 1000).toString();
    return {ts, sig: createHmac('sha256', secret).update(`${ts}.${body}`).digest('hex')};
}

/** The first error the platform names (422/409/413/429/403 all use `errors[0].message`). */
export function firstError(json: unknown): string | null {
    const errors = (json as {errors?: {message?: unknown}[]} | null)?.errors;
    const message = Array.isArray(errors) ? errors[0]?.message : undefined;
    return typeof message === 'string' && message.trim() ? message : null;
}

/**
 * Turns the platform's answer into what the form shows. 200 carries `reference` (RQ-…). A refusal
 * the buyer can act on carries `errors[0].message`, written for the buyer. Anything else (401
 * signature or clock, the gateway's own 403 without `errors`, 5xx) is ours, so a generic message.
 */
export function readPlatformResponse(status: number, json: unknown, signedIn: boolean): PlatformSubmitResult {
    const body = json as {reference?: unknown; errors?: unknown} | null;
    if (status >= 200 && status < 300) {
        if (typeof body?.reference === 'string' && body.reference) return {ok: true, ref: body.reference, signedIn};
        console.error('[submitToPlatform] 2xx with no reference');
        return {ok: false, error: GENERIC_ERROR};
    }
    if ([403, 409, 413, 422, 429].includes(status)) {
        if (status === 422) console.error('[submitToPlatform] 422: client gate and platform contract disagree', body?.errors);
        const message = firstError(json);
        if (message) return {ok: false, error: message};
    }
    console.error(`[submitToPlatform] platform responded ${status}`);
    return {ok: false, error: GENERIC_ERROR};
}

/**
 * The platform Request API takes no files yet (PLAT-325). Drop request- and line-level
 * `attachments`, so a file a buyer attached earlier is not silently kept as a dead reference in
 * the brief; the demo build hides upload (NEXT_PUBLIC_REQUEST_UPLOADS=off).
 */
export function withoutAttachments(wire: Record<string, unknown>): Record<string, unknown> {
    const {attachments: _files, lines, ...rest} = wire;
    return {
        ...rest,
        ...(Array.isArray(lines)
            ? {lines: lines.map((line) => {
                if (!line || typeof line !== 'object') return line;
                const {attachments: _lineFiles, ...kept} = line as Record<string, unknown>;
                return kept;
            })}
            : lines === undefined ? {} : {lines}),
    };
}
