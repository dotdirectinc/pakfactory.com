'use client';

import {useActionState, useEffect, useRef, useState, type InputHTMLAttributes} from 'react';
import {Button} from '@pakfactory/ui/components/button';
import {Input} from '@pakfactory/ui/components/input';
import {Label} from '@pakfactory/ui/components/label';
import {saveProfile, searchOrganizations, type ProfileFormState} from '@/lib/account/platform-actions';
import type {CustomerProfile} from '@/lib/customer-api/client';

/**
 * The buyer's profile (`PUT /customer/profile`). The company field searches organizations
 * PakFactory already knows, but picking one only fills in the name: it never links the
 * buyer to that organization. Staff do that in onboarding.
 */
export function ProfileForm({profile}: {profile: CustomerProfile | null}) {
    const [state, action, pending] = useActionState<ProfileFormState, FormData>(saveProfile, {});
    const [company, setCompany] = useState(profile?.companyName ?? '');
    const [matches, setMatches] = useState<{id: string; name: string}[]>([]);
    const picked = useRef(false);

    useEffect(() => {
        if (picked.current) {
            picked.current = false;
            return;
        }
        if (company.trim().length < 3) {
            setMatches([]);
            return;
        }
        let cancelled = false;
        const timer = setTimeout(() => {
            void searchOrganizations(company).then((found) => {
                if (!cancelled) setMatches(found);
            });
        }, 300);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [company]);

    return (
        <form action={action} className="flex max-w-lg flex-col gap-4">
            <Field id="fullName" name="fullName" label="Full name" autoComplete="name" defaultValue={profile?.fullName ?? ''} maxLength={200} required />
            <div className="relative">
                <Field
                    id="companyName"
                    name="companyName"
                    label="Company"
                    autoComplete="off"
                    value={company}
                    onChange={(event) => setCompany(event.target.value)}
                    maxLength={200}
                    required
                    hint="Start typing to find your company. If it isn't listed, keep what you typed."
                />
                {matches.length > 0 ? (
                    <ul role="listbox" className="absolute top-[4.5rem] z-10 w-full overflow-hidden rounded-md border border-border bg-popover shadow-md">
                        {matches.map((organization) => (
                            <li key={organization.id}>
                                <button
                                    type="button"
                                    className="w-full px-3 py-2 text-left text-sm hover:bg-muted"
                                    onClick={() => {
                                        picked.current = true;
                                        setCompany(organization.name);
                                        setMatches([]);
                                    }}
                                >
                                    {organization.name}
                                </button>
                            </li>
                        ))}
                    </ul>
                ) : null}
            </div>
            <Field id="companyWebsite" name="companyWebsite" label="Company website (optional)" placeholder="yourcompany.com" defaultValue={profile?.companyWebsite ?? ''} />
            <div className="grid gap-4 sm:grid-cols-2">
                <Field id="phone" name="phone" type="tel" label="Phone (optional)" autoComplete="tel" defaultValue={profile?.phone ?? ''} />
                <Field id="country" name="country" label="Country (optional)" placeholder="CA" maxLength={2} defaultValue={profile?.country ?? ''} hint="Two-letter code, for example CA or US." />
            </div>
            <div className="flex items-start gap-2">
                <input id="acceptTerms" name="acceptTerms" type="checkbox" className="mt-1 size-4" defaultChecked={Boolean(profile)} />
                <Label htmlFor="acceptTerms" className="text-sm font-normal leading-snug">
                    I accept PakFactory&apos;s Terms of Service and Privacy Policy.
                </Label>
            </div>
            {state.error ? (
                <p role="alert" className="text-sm text-destructive">
                    {state.error}
                </p>
            ) : null}
            <Button type="submit" className="w-fit px-6" disabled={pending}>
                {pending ? 'Saving…' : profile ? 'Save changes' : 'Continue'}
            </Button>
        </form>
    );
}

function Field({label, id, hint, ...input}: InputHTMLAttributes<HTMLInputElement> & {label: string; id: string; hint?: string}) {
    return (
        <div className="flex flex-col gap-2">
            <Label htmlFor={id}>{label}</Label>
            <Input id={id} {...input} />
            {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
        </div>
    );
}
