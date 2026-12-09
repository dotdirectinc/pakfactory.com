import { ProfileView } from "@/components/settings/profile/profile-view";
import { getProfile } from "@/lib/api/profile";

export const metadata = {
  title: "Profile — Settings",
};

export const dynamic = "force-dynamic";

export default async function SettingsProfilePage() {
  const profile = await getProfile();
  return <ProfileView initialProfile={profile} />;
}
