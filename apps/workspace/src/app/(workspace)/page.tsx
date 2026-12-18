import { Button } from "@pakfactory/ui/components/button";
import { CompanyBanner } from "@/components/home";
import { EmptyState } from "@/components/ui";
import { companyNotice } from "@/lib/account/rules";
import { getAccount } from "@/lib/api/account";
import { loadMe } from "@/lib/auth/session";
import { HOME_COPY, homeGreeting } from "@/lib/copy/home";
import { WEBSITE_ROUTES } from "@/lib/workspace/routes";

export const metadata = {
  title: HOME_COPY.navLabel,
};

export const dynamic = "force-dynamic";

/**
 * Home (PLAT-232), with the company banner (PLAT-221). It shows no requests: they are sample data until the requests API is
 * connected (PLAT-127), so every buyer gets the "Start a request" card.
 */
export default async function HomePage() {
  const [me, account] = await Promise.all([loadMe(), getAccount()]);

  return (
    <div className="flex w-full flex-col gap-6">
      <h1 className="text-xl font-semibold tracking-tight text-foreground">
        {homeGreeting(me.profile?.firstName)}
      </h1>
      <CompanyBanner notice={companyNotice(account)} companyName={account.company?.name ?? account.companyRequest?.companyName ?? null} />
      <EmptyState
        title={HOME_COPY.startTitle}
        description={HOME_COPY.startDescription}
        action={
          <Button asChild>
            <a href={WEBSITE_ROUTES.request} target="_blank" rel="noreferrer">
              {HOME_COPY.startAction}
            </a>
          </Button>
        }
      />
    </div>
  );
}
