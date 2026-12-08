import {redirect} from 'next/navigation';
import type {Metadata} from 'next';
import {LoginPageView} from '@/components/login/login-page-view';
import {safeNext} from '@pakfactory/supabase/session';
import {hasLiveSession} from '@/lib/account/platform-me';
import {robotsDirectiveToMetadata} from '@/lib/seo';

export const metadata: Metadata = {
    title: 'Login',
    robots: robotsDirectiveToMetadata({index: false, follow: false}),
};

/** Notices that are good news, not faults: shown neutrally rather than in red. */
const INFO_NOTICES = new Set(['confirmed', 'password_reset']);

/** Messages for the callback handler's `?error=` values (see app/auth/callback). */
const CALLBACK_ERRORS: Record<string, string> = {
    link_invalid: 'That link was not valid. Sign in below, or request a new code.',
    link_expired:
        'That link has already been used or has expired. Sign in below, or request a new code.',
    // Cancelling is a choice, not a fault — say nothing that reads like an error.
    oauth_cancelled: 'Google sign-in was cancelled. You can sign in with your email instead.',
    oauth_failed: "Google sign-in didn't complete. Try again, or sign in with your email.",
    // Platform session notices (`workspace` branch).
    confirmed: 'Your email is confirmed. Sign in to continue.',
    password_reset: 'Your password was changed. Sign in with the new one.',
    expired: 'Your session ended. Sign in again.',
};

export default async function LoginPage({
    searchParams,
}: {
    searchParams: Promise<{error?: string; next?: string}>;
}) {
    const {error, next} = await searchParams;
    const destination = safeNext(next);

    // Showing a sign-in form to someone already signed in is a dead end that
    // invites them to re-enter credentials for no reason.
    if (await hasLiveSession()) {
        redirect(destination);
    }

    return (
        <LoginPageView
            next={destination}
            notice={error ? CALLBACK_ERRORS[error] : undefined}
            noticeTone={error && INFO_NOTICES.has(error) ? 'info' : 'error'}
        />
    );
}
