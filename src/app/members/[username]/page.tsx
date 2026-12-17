import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, CalendarDays, Settings, ShieldCheck } from "lucide-react";
import { membersMock } from "@/data/members";
import { discussionsMock } from "@/data/discussions";
import { schematicsMock } from "@/data/schematics";
import { showcasesMock } from "@/data/showcases";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { MemberProfileTabs } from "@/components/members/member-profile-tabs";
import { DemoNoticeBanner } from "@/components/shared/demo-notice-banner";
import {
  loadCurrentMemberContext,
  loadPublicProfile,
} from "@/features/profiles/queries/profile-queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const liveProfile = await loadPublicProfile(username);
  if (liveProfile) {
    return {
      title: `${liveProfile.displayName} (@${liveProfile.username})`,
      description:
        liveProfile.bio ??
        `Public Lunex Community member profile for @${liveProfile.username}.`,
    };
  }

  const member = membersMock.find(
    (m) => m.username.toLowerCase() === username.toLowerCase()
  );
  if (!member) return { title: "Member Not Found" };
  return {
    title: `${member.displayName} (@${member.username})`,
    description: member.bio,
  };
}

function formatJoinDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return "Lunex Member";
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export default async function MemberProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  const liveProfile = await loadPublicProfile(username);

  if (liveProfile) {
    const { profile: currentMemberProfile } = await loadCurrentMemberContext();
    const isOwnProfile =
      currentMemberProfile?.username.toLowerCase() ===
      liveProfile.username.toLowerCase();

    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10 space-y-8">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Members", href: "/members" },
            { label: `@${liveProfile.username}` },
          ]}
        />

        <section className="overflow-hidden rounded-xl border border-[#242a3f] bg-[#11131c]">
          <div className="h-32 sm:h-40 w-full bg-gradient-to-r from-[#231d47] via-[#171d36] to-[#111728] border-b border-[#242a3f]" />

          <div className="px-6 pb-6 sm:px-8">
            <div className="-mt-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                <UserAvatar
                  username={liveProfile.username}
                  displayName={liveProfile.displayName}
                  avatarUrl={liveProfile.avatarUrl}
                  color="#6552e8"
                  size="xl"
                  className="ring-4 ring-[#11131c]"
                />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-display text-2xl font-bold text-[#f1f3f9] sm:text-3xl">
                      {liveProfile.displayName}
                    </h1>
                    <Badge tone="violet">Member</Badge>
                  </div>
                  <p className="font-mono text-xs text-[#adb6cf]">
                    @{liveProfile.username}
                    {liveProfile.minecraftIgn
                      ? ` · IGN: ${liveProfile.minecraftIgn}`
                      : ""}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-[#adb6cf]">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays
                    className="h-4 w-4 text-[#5eb2ff]"
                    aria-hidden="true"
                  />
                  <span>Joined {formatJoinDate(liveProfile.createdAt)}</span>
                </span>
                {isOwnProfile ? (
                  <Link
                    href="/settings/profile"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[#2d3550] bg-[#171a26] px-3 py-1.5 text-xs font-medium text-[#f1f3f9] hover:bg-[#1f2435]"
                  >
                    <Settings className="h-3.5 w-3.5 text-[#a594ff]" aria-hidden="true" />
                    <span>Edit Profile</span>
                  </Link>
                ) : null}
              </div>
            </div>

            <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[#d9e0f2]">
              {liveProfile.bio ||
                "This Lunex Community builder has not added a bio yet."}
            </p>
          </div>
        </section>

        <DemoNoticeBanner
          compact
          message="Live member profile loaded from Supabase PostgreSQL. Forum discussions, schematics, and showcase contributions will connect in Phase 2."
        />

        <MemberProfileTabs
          discussions={[]}
          schematics={[]}
          showcases={[]}
          activity={[]}
        />
      </div>
    );
  }

  const member = membersMock.find(
    (m) => m.username.toLowerCase() === username.toLowerCase()
  );

  if (!member) {
    notFound();
  }

  const memberDiscussions = discussionsMock.filter(
    (d) => d.authorUsername === member.username
  );
  const memberSchematics = schematicsMock.filter(
    (s) => s.authorUsername === member.username
  );
  const memberShowcases = showcasesMock.filter(
    (s) => s.authorUsername === member.username
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10 space-y-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Members", href: "/members" },
          { label: `@${member.username}` },
        ]}
      />

      <DemoNoticeBanner
        compact
        message="Public member profile preview using sample community data."
      />

      <section className="overflow-hidden rounded-xl border border-[#242a3f] bg-[#11131c]">
        <div
          className={`h-32 sm:h-40 w-full bg-gradient-to-r ${member.coverTone} border-b border-[#242a3f]`}
        />

        <div className="px-6 pb-6 sm:px-8">
          <div className="-mt-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <UserAvatar
                username={member.username}
                displayName={member.displayName}
                color={member.avatarColor}
                size="xl"
                className="ring-4 ring-[#11131c]"
              />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display text-2xl font-bold text-[#f1f3f9] sm:text-3xl">
                    {member.displayName}
                  </h1>
                  <Badge tone="violet">{member.role}</Badge>
                </div>
                <p className="font-mono text-xs text-[#adb6cf]">
                  @{member.username} · IGN: {member.minecraftIgn} ({member.edition})
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#adb6cf]">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-[#5eb2ff]" aria-hidden="true" />
                <span>Joined {member.joinDate}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#f1f3f9]">
                <ShieldCheck className="h-4 w-4 text-[#34d399]" aria-hidden="true" />
                <span className="tabular-nums">{member.reputation} Reputation</span>
              </span>
            </div>
          </div>

          <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[#d9e0f2]">
            {member.bio}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-[#242a3f] bg-[#171a26] p-3.5">
              <p className="text-xs text-[#8e98b5]">Discussions</p>
              <p className="mt-1 font-display text-xl font-bold text-[#f1f3f9] tabular-nums">
                {member.stats.discussions}
              </p>
            </div>
            <div className="rounded-lg border border-[#242a3f] bg-[#171a26] p-3.5">
              <p className="text-xs text-[#8e98b5]">Schematics</p>
              <p className="mt-1 font-display text-xl font-bold text-[#f1f3f9] tabular-nums">
                {member.stats.schematics}
              </p>
            </div>
            <div className="rounded-lg border border-[#242a3f] bg-[#171a26] p-3.5">
              <p className="text-xs text-[#8e98b5]">Showcases</p>
              <p className="mt-1 font-display text-xl font-bold text-[#f1f3f9] tabular-nums">
                {member.stats.showcases}
              </p>
            </div>
            <div className="rounded-lg border border-[#242a3f] bg-[#171a26] p-3.5">
              <p className="text-xs text-[#8e98b5]">Helpful Answers</p>
              <p className="mt-1 font-display text-xl font-bold text-[#f1f3f9] tabular-nums">
                {member.stats.helpfulAnswers}
              </p>
            </div>
          </div>

          {member.badges.length > 0 ? (
            <div className="mt-6 border-t border-[#242a3f] pt-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8e98b5]">
                <Award className="h-4 w-4 text-[#fcd374]" aria-hidden="true" />
                <span>Community Badges</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {member.badges.map((badge) => (
                  <div
                    key={badge.id}
                    className="rounded-lg border border-[#242a3f] bg-[#171a26] px-3 py-2"
                  >
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                    <p className="mt-1 text-xs text-[#adb6cf]">{badge.description}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <MemberProfileTabs
        discussions={memberDiscussions}
        schematics={memberSchematics}
        showcases={memberShowcases}
        activity={member.recentActivity}
      />
    </div>
  );
}
