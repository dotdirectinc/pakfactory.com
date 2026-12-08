import type {ReactNode} from 'react';
import {headers} from 'next/headers';
import {PATHNAME_HEADER} from '@/proxy';
import {AccountShell} from '@/components/account/account-shell';
import {loadMe} from '@/lib/account/platform-me';
import {WWW_ROUTES} from '@/lib/www-routes';

/**
 * Account chrome AND the auth gate for every /account/* route (PROD-1426).
 *
 * `workspace` branch: the gate is the platform session. `loadMe` sends a visitor with no
 * session to /login?next=<requested page>, and an expired one through /auth/refresh.
 * The requested path comes from the proxy (`PATHNAME_HEADER`), as before.
 */
export default async function AccountRouteLayout({children}: {children: ReactNode}) {
    const requested = (await headers()).get(PATHNAME_HEADER) ?? WWW_ROUTES.account;
    const me = await loadMe(requested);
    const email = me.user?.email ?? '';

    return (
        <AccountShell displayName={me.profile?.fullName || email} email={email}>
            {children}
        </AccountShell>
    );
}
