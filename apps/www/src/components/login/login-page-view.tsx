import {AuthSplitLayout} from '@pakfactory/auth-ui/auth-split-layout';
import Logo from '@/components/layout/logo';
import {LoginForm} from '@/components/login/login-form';
import {LOGIN_COPY} from '@/lib/copy/login';
import {WWW_ROUTES} from '@/lib/www-routes';

export function LoginPageView({
    next,
    notice,
    noticeTone = 'error',
}: {
    next?: string;
    notice?: string;
    /** `info` for good news (email confirmed, password changed), shown above the form. */
    noticeTone?: 'error' | 'info';
}) {
    return (
        <AuthSplitLayout
            logo={<Logo />}
            homeHref={WWW_ROUTES.home}
            testimonial={{
                quote: LOGIN_COPY.testimonialQuote,
                attribution: LOGIN_COPY.testimonialAttribution,
            }}
        >
            <div className="flex w-full flex-col items-center gap-4">
                {notice ? (
                    <p
                        role={noticeTone === 'info' ? 'status' : 'alert'}
                        className={
                            noticeTone === 'info'
                                ? 'w-full max-w-sm rounded-md border border-border bg-muted px-3 py-2 text-sm text-foreground'
                                : 'w-full max-w-sm text-sm text-destructive'
                        }
                    >
                        {notice}
                    </p>
                ) : null}
                <LoginForm next={next} />
            </div>
        </AuthSplitLayout>
    );
}
