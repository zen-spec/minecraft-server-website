import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { loadCurrentMemberContext } from "@/features/profiles/queries/profile-queries";
import { loadDashboardSchematicsData } from "@/features/schematics/queries/schematic-queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Member Dashboard",
  description:
    "Manage your Lunex Community member profile, uploaded schematics, favorites, and account workspace.",
};

export default async function DashboardPage() {
  const { user, profile, profileError } = await loadCurrentMemberContext();

  if (!user) {
    redirect("/login");
  }

  const { uploads, favorites } = await loadDashboardSchematicsData();

  return (
    <div>
      <PageHeader
        title="Member Dashboard"
        description="Your authenticated Lunex Community workspace, schematic submissions, favorites, and profile completion status."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Dashboard" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <DashboardClient
          user={user}
          profile={profile}
          profileError={profileError}
          uploads={uploads}
          favorites={favorites}
        />
      </div>
    </div>
  );
}
