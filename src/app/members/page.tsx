import type { Metadata } from "next";
import { membersMock } from "@/data/members";
import { PageHeader } from "@/components/layout/page-header";
import { MemberCard } from "@/components/members/member-card";
import { DemoNoticeBanner } from "@/components/shared/demo-notice-banner";

export const metadata: Metadata = {
  title: "Community Members",
  description: "Explore active LunexSMP builders, redstone engineers, and wiki guides.",
};

export default function MembersPage() {
  return (
    <div>
      <PageHeader
        title="Community Members"
        description="Meet sample LunexSMP builders, redstone mentors, and town coordinators."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Members" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10 space-y-6">
        <DemoNoticeBanner
          compact
          message="Member roster displays centralized sample profiles for prototype navigation."
        />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {membersMock.map((member) => (
            <MemberCard key={member.username} member={member} />
          ))}
        </div>
      </div>
    </div>
  );
}
