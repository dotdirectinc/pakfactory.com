import type {ReactNode} from 'react';
import type {AccountIdentity} from '@pakfactory/supabase/session';
import {identityFromMe, loadSignedInMe} from '@/lib/auth/shared-session';
import {RequestViewerSync} from '@/lib/request/request-root';
import './request.css';

/**
 * Isolated wizard chrome — no site nav (POC BriefBuilder / Request Builder).
 *
 * Reads the viewer HERE, on the server, rather than from a client hook. The
 * draft lives in localStorage and renders immediately, so a client-side fetch
 * would paint empty contact fields first and then fill them — the buyer sees
 * their own name appear a beat late, or starts typing into a field that is
 * about to be overwritten. Resolving it before the tree renders removes the
 * race entirely.
 *
 * `RequestRoot` lives on the root layout; this layout only syncs the viewer
 * into that provider via {@link RequestViewerSync}.
 *
 * The viewer is the website session or the shared workspace cookie (ADR-030).
 * Failure is not fatal: an anonymous visitor and an API blip both mean "no
 * prefill", and the form is fully usable either way.
 */
export default async function RequestLayout({children}: {children: ReactNode}) {
    let viewer: AccountIdentity | null = null;
    try {
        const me = await loadSignedInMe();
        viewer = me ? identityFromMe(me) : null;
    } catch {
        viewer = null;
    }

    return (
        <>
            <RequestViewerSync viewer={viewer} />
            {children}
        </>
    );
}
