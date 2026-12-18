import { CompanyCard, ProfileView, SignInMethods } from "@/components/settings/profile";
import { getAccount } from "@/lib/api/account";
import { getGoogleLinkStatus } from "@/lib/api/google-link";
import { getProfile } from "@/lib/api/profile";

export const metadata = {
  title: "Profile — Settings",
};

export const dynamic = "force-dynamic";

export default async function SettingsProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ google?: string }>;
}) {
  const [{ google }, profile, googleLink, account] = await Promise.all([
    searchParams,
    getProfile(),
    getGoogleLinkStatus(),
    getAccount(),
  ]);
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <CompanyCard company={account.company} companyRequest={account.companyRequest} />
      <ProfileView initialProfile={profile} />
      {/* Left out when the link status cannot be read (API down or Google off in this env). */}
      {googleLink ? <SignInMethods status={googleLink} result={google} /> : null}
    </div>
  );
}
