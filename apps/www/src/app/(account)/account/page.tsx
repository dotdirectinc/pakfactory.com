import Link from 'next/link';
import type {ReactNode} from 'react';
import {ProfileForm} from '@/components/account/platform/profile-form';
import {loadMe} from '@/lib/account/platform-me';
import {WWW_ROUTES} from '@/lib/www-routes';

/**
 * Account home (`workspace` branch). What the buyer sees follows `GET /customer/me`
 * status only (PLAT-133): registration incomplete, profile required, onboarding pending,
 * or the organization home once staff have linked them.
 */
export default async function AccountIndexPage() {
    const me = await loadMe(WWW_ROUTES.account);

    if (me.status === 'REGISTRATION_INCOMPLETE') {
        return (
            <Panel title="We're finishing your sign-up">
                Your email is confirmed, but we couldn&apos;t finish setting up your account. Sign out and sign in
                again to complete it.
            </Panel>
        );
    }

    if (me.status === 'PROFILE_REQUIRED') {
        return (
            <section className="flex flex-col gap-6">
                <div className="flex flex-col gap-2">
                    <h1 className="text-2xl font-semibold tracking-tight">Tell us about you and your company</h1>
                    <p className="text-muted-foreground">We use this to set up your account with the right team.</p>
                </div>
                <ProfileForm profile={null} />
            </section>
        );
    }

    if (me.status === 'ONBOARDING_PENDING') {
        return (
            <section className="flex flex-col gap-8">
                <Panel title={`Thanks, ${me.profile?.fullName ?? 'you’re all set'}`}>
                    We&apos;re setting up your account for <strong>{me.profile?.companyName}</strong>. A PakFactory team
                    member will connect you to your company; we&apos;ll email you when it&apos;s ready.
                </Panel>
                <details className="max-w-lg">
                    <summary className="cursor-pointer text-sm font-medium">Edit your profile</summary>
                    <div className="pt-6">
                        <ProfileForm profile={me.profile} />
                    </div>
                </details>
            </section>
        );
    }

    return (
        <section className="flex flex-col gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{me.organization?.name}</h1>
            <p className="text-muted-foreground">
                Welcome back, {me.profile?.fullName ?? me.user?.email}.
                {me.roles.length > 0 ? ` Your role: ${me.roles.map((role) => role.name).join(', ')}.` : ''}
            </p>
            <p className="pt-4">
                <Link href={WWW_ROUTES.accountRequests} className="underline">
                    View your requests
                </Link>
            </p>
        </section>
    );
}

function Panel({title, children}: {title: string; children: ReactNode}) {
    return (
        <section className="max-w-xl rounded-md border border-border bg-card p-6">
            <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-2 text-muted-foreground">{children}</p>
        </section>
    );
}
