'use client';

import {useNavAccount} from '@/lib/auth/use-nav-account';
import {workspaceLoginHref, workspaceOrigin} from '@/lib/auth/workspace-signin';
import {WWW_ROUTES} from '@/lib/www-routes';

/**
 * Bookmarks require a signed-in session. Guests are
 * sent to login / sign-up; storage stays in the browser after they sign in.
 */
export function useBookmarkAuth(): {
    canBookmark: boolean;
    pending: boolean;
    loginHref: (returnPath: string) => string;
    signUpHref: (returnPath: string) => string;
} {
    const session = useNavAccount();
    const canBookmark = session.status === 'signed-in';
    const pending = session.status === 'pending';

    return {
        canBookmark,
        pending,
        loginHref: (returnPath: string) => {
            const path = returnPath || '/';
            const absolute =
                typeof window === 'undefined'
                    ? path
                    : new URL(path, window.location.origin).href;
            return workspaceLoginHref(absolute, `${WWW_ROUTES.login}?next=${encodeURIComponent(path)}`);
        },
        signUpHref: (returnPath: string) => {
            const path = returnPath || '/';
            const fallback = `${WWW_ROUTES.signUp}?next=${encodeURIComponent(path)}`;
            const origin = workspaceOrigin();
            if (!origin) return fallback;
            const absolute =
                typeof window === 'undefined'
                    ? path
                    : new URL(path, window.location.origin).href;
            return `${origin}/sign-up?next=${encodeURIComponent(absolute)}`;
        },
    };
}
