import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { ProfileSettingsForm } from "@/components/profiles/profile-settings-form";
import { loadCurrentMemberContext } from "@/features/profiles/queries/profile-queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Profile Settings",
  description:
    "Update your Lunex Community display name, username, Minecraft IGN, bio, and profile visibility.",
};

export default async function ProfileSettingsPage() {
  const { user, profile, profileError } = await loadCurrentMemberContext();

  if (!user) {
    redirect("/login");
  }

  return (
    <div>
      <PageHeader
        title="Profile Settings"
        description="Manage your public Lunex Community profile and inspect your Supabase account verification state."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Dashboard", href: "/dashboard" },
          { label: "Profile Settings" },
        ]}
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <ProfileSettingsForm
          user={user}
          profile={profile}
          profileError={profileError}
        />
      </div>
    </div>
  );
}
