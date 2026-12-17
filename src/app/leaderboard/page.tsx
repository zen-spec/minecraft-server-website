import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { LeaderboardClient } from "@/components/leaderboard/leaderboard-client";

export const metadata: Metadata = {
  title: "Community Leaderboard",
  description:
    "View demo rankings for active LunexSMP members, schematic creators, helpful mentors, and showcase builders.",
};

export default function LeaderboardPage() {
  return (
    <div>
      <PageHeader
        title="Community Leaderboard"
        description="Rankings across forum discussions, schematic downloads, showcase builds, and helpful community answers."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Leaderboard" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <LeaderboardClient />
      </div>
    </div>
  );
}
