'use client';

import {useEffect, useState} from 'react';

import {hasAuthCookie} from '@/lib/auth/nav-session-flag';

/**
 * Header account state resolved in the browser (PROD-2754).
 *
 * `workspace` branch: the session is the platform's (Cognito tokens in HttpOnly cookies),
 * so the browser asks `/auth/me` for the display name instead of reading a Supabase
 * session. Visitors without the `pfw_signed_in` or `pfws_signed_in` flag skip the request.
 *
 * Display only. Account pages authorize on the server against `/customer/me`.
 */

export type NavAccount = {
    displayName: string;
    email: string;
    avatarUrl?: string;
};

export type NavAccountState =
    | {status: 'pending'}
    | {status: 'signed-out'}
    | {status: 'signed-in'; account: NavAccount};

export function useNavAccount(): NavAccountState {
    const [state, setState] = useState<NavAccountState>({status: 'pending'});

    useEffect(() => {
        if (!hasAuthCookie()) {
            setState({status: 'signed-out'});
            return;
        }
        let active = true;
        // The header must never take the page down: any failure reads as signed out.
        fetch('/auth/me', {credentials: 'same-origin', cache: 'no-store'})
            .then((res) => (res.ok ? res.json() : {signedIn: false}))
            .then((body: {signedIn: boolean; displayName?: string; email?: string}) => {
                if (!active) return;
                setState(
                    body.signedIn
                        ? {
                              status: 'signed-in',
                              account: {displayName: body.displayName ?? '', email: body.email ?? ''},
                          }
                        : {status: 'signed-out'},
                );
            })
            .catch(() => active && setState({status: 'signed-out'}));
        return () => {
            active = false;
        };
    }, []);

    return state;
}
