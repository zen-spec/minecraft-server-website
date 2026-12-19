import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { loadCurrentMemberContext } from "@/features/profiles/queries/profile-queries";
import { loadDashboardSchematicsData } from "@/features/schematics/queries/schematic-queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Member Dashboard",
  description:
    "Manage your Lunex Community member profile, uploaded schematics, favorites, and account workspace.",
};

async function DashboardDataLoader() {
  const [{ user, profile, profileError }, { uploads, favorites }] =
    await Promise.all([
      loadCurrentMemberContext(),
      loadDashboardSchematicsData(),
    ]);

  if (!user) {
    redirect("/login");
  }

  return (
    <DashboardClient
      user={user}
      profile={profile}
      profileError={profileError}
      uploads={uploads}
      favorites={favorites}
    />
  );
}

export default async function DashboardPage() {
  const { user } = await loadCurrentMemberContext();

  if (!user) {
    redirect("/login");
  }

  return (
    <div>
      <PageHeader
        title="Member Dashboard"
        description="Your authenticated Lunex Community workspace, schematic submissions, favorites, and profile completion status."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Dashboard" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <Suspense
          fallback={
            <div className="space-y-6">
              <LoadingSkeleton
                variant="list"
                count={2}
                label="Loading member dashboard..."
              />
              <LoadingSkeleton
                variant="cards"
                count={3}
                label="Loading submissions..."
              />
            </div>
          }
        >
          <DashboardDataLoader />
        </Suspense>
      </div>
    </div>
  );
}
