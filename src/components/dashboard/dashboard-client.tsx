"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  Bookmark,
  CheckCircle2,
  Circle,
  ExternalLink,
  FilePlus2,
  Loader2,
  MailCheck,
  MessageSquarePlus,
  Settings,
} from "lucide-react";
import { toast } from "sonner";
import { discussionsMock } from "@/data/discussions";
import { notificationsMock } from "@/data/notifications";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { DemoNoticeBanner } from "@/components/shared/demo-notice-banner";
import { DiscussionCard } from "@/components/forum/discussion-card";
import { SchematicCardLive } from "@/features/schematics/components/schematic-card-live";
import { EmptyState } from "@/components/shared/empty-state";
import { sendVerificationEmailAction } from "@/features/auth/actions/auth-actions";
import type { AuthenticatedUser } from "@/types/auth";
import type { PrivateMemberProfile } from "@/types/profile";
import type { SchematicSummary } from "@/features/schematics/types/schematic";

interface DashboardClientProps {
  user: AuthenticatedUser;
  profile: PrivateMemberProfile | null;
  profileError: string | null;
  uploads?: SchematicSummary[];
  favorites?: SchematicSummary[];
}

export function DashboardClient({
  user,
  profile,
  profileError,
  uploads = [],
  favorites = [],
}: DashboardClientProps) {
  const [sendingVerify, setSendingVerify] = useState(false);
  const [uploadFilter, setUploadFilter] = useState<
    "all" | "draft" | "pending_review" | "approved" | "rejected"
  >("all");

  const displayName = profile?.displayName || user.name || "Community Member";
  const avatarKey = profile?.username || user.email;

  const discussionPreviews = discussionsMock.slice(0, 2);
  const filteredUploads = uploads.filter((item) => {
    if (uploadFilter === "all") return true;
    if (uploadFilter === "draft") {
      return item.status === "draft" || item.status === "pending_upload";
    }
    return item.status === uploadFilter;
  });

  const profileChecklist = [
    { label: "Create Supabase member account", done: true },
    { label: "Configure member username", done: Boolean(profile?.username) },
    { label: "Link Minecraft IGN", done: Boolean(profile?.minecraftIgn) },
    { label: "Add builder bio", done: Boolean(profile?.bio) },
    { label: "Verify account email", done: user.emailVerified },
  ];
  const completedCount = profileChecklist.filter((item) => item.done).length;
  const completionPercent = Math.round(
    (completedCount / profileChecklist.length) * 100
  );

  async function handleResendVerification() {
    setSendingVerify(true);
    try {
      const result = await sendVerificationEmailAction();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Verification email sent. Check your inbox.");
    } catch {
      toast.error("Unable to send verification email right now.");
    } finally {
      setSendingVerify(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 rounded-xl border border-[#2d3550] bg-[#11131c] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <UserAvatar
            username={avatarKey}
            displayName={displayName}
            avatarUrl={profile?.avatarUrl ?? null}
            color="#6552e8"
            size="lg"
          />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-bold text-[#f1f3f9]">
                Welcome back, {displayName}
              </h2>
              {profile?.staffRole ? (
                <Badge tone="violet">{profile.staffRole}</Badge>
              ) : null}
              {user.emailVerified ? (
                <Badge tone="emerald">Verified Email</Badge>
              ) : (
                <Badge tone="amber">Email Unverified</Badge>
              )}
            </div>
            <p className="text-sm text-[#adb6cf]">
              {profile ? (
                <>
                  Signed in as{" "}
                  <span className="font-mono text-[#c5baff]">
                    @{profile.username}
                  </span>
                  {profile.minecraftIgn ? (
                    <>
                      {" · "}IGN:{" "}
                      <span className="font-mono text-[#d9e0f2]">
                        {profile.minecraftIgn}
                      </span>
                    </>
                  ) : null}
                </>
              ) : (
                <>
                  Signed in as{" "}
                  <span className="font-mono text-[#c5baff]">{user.email}</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/settings/profile"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#55628c] bg-[#171a26] px-4 py-2 text-sm font-semibold text-[#f1f3f9] hover:bg-[#1f2435]"
          >
            <Settings className="h-4 w-4 text-[#a594ff]" aria-hidden="true" />
            <span>Profile Settings</span>
          </Link>
          {profile ? (
            <Link
              href={`/members/${profile.username}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#2d3550] bg-[#171a26] px-4 py-2 text-sm font-semibold text-[#f1f3f9] hover:bg-[#1f2435]"
            >
              <ExternalLink className="h-4 w-4 text-[#5eb2ff]" aria-hidden="true" />
              <span>Public Profile</span>
            </Link>
          ) : null}
          <Link
            href="/forum/create"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#6552e8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#7563f2]"
          >
            <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
            <span>New Thread</span>
          </Link>
        </div>
      </div>

      {!profile ? (
        <div
          role="alert"
          className="flex flex-col gap-4 rounded-xl border border-[#fcd374]/40 bg-[#fcd374]/10 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#fcd374]"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#f1f3f9]">
                Your member profile is not initialized yet
              </p>
              <p className="text-xs text-[#d9e0f2]">
                {profileError ||
                  "Apply the Supabase SQL migration so new signups automatically create their profile row."}
              </p>
            </div>
          </div>
          <Link
            href="/settings/profile"
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-[#6552e8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#7563f2]"
          >
            Complete Profile Setup
          </Link>
        </div>
      ) : null}

      {!user.emailVerified ? (
        <div className="flex flex-col gap-4 rounded-xl border border-[#2d3550] bg-[#11131c] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#f1f3f9]">
              Verify your email address
            </p>
            <p className="text-xs text-[#adb6cf]">
              Email verification is handled by Supabase Auth and requires email delivery configured in your Supabase project.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={sendingVerify}
            onClick={handleResendVerification}
            className="min-h-11 shrink-0"
          >
            {sendingVerify ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Sending...</span>
              </>
            ) : (
              <>
                <MailCheck className="h-4 w-4" aria-hidden="true" />
                <span>Send Verification Email</span>
              </>
            )}
          </Button>
        </div>
      ) : null}

      <DemoNoticeBanner
        compact
        message="Authentication, your member profile, forum threads, and schematic library submissions/favorites are connected to Supabase. Notifications remain a sample preview."
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Tabs defaultValue="uploads">
            <TabsList aria-label="Dashboard sections" className="w-full justify-start">
              <TabsTrigger value="uploads">
                My Uploads ({uploads.length})
              </TabsTrigger>
              <TabsTrigger value="saved">
                Favorites ({favorites.length})
              </TabsTrigger>
              <TabsTrigger value="discussions">
                Forum Previews
              </TabsTrigger>
            </TabsList>

            <TabsContent value="uploads" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { key: "all", label: "All" },
                      { key: "draft", label: "Drafts" },
                      { key: "pending_review", label: "Pending Review" },
                      { key: "approved", label: "Approved" },
                      { key: "rejected", label: "Rejected" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setUploadFilter(tab.key)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                        uploadFilter === tab.key
                          ? "border-[#6552e8] bg-[#6552e8] text-white"
                          : "border-[#2a314a] bg-[#141722] text-[#adb6cf] hover:text-[#f1f3f9]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <Link
                  href="/schematics/upload"
                  className="inline-flex min-h-9 items-center rounded-lg bg-[#6552e8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#7563f2]"
                >
                  Upload Schematic
                </Link>
              </div>

              {filteredUploads.length === 0 ? (
                <EmptyState
                  icon={FilePlus2}
                  title={
                    uploads.length === 0
                      ? "No schematic uploads yet"
                      : "No submissions match this status"
                  }
                  description="Upload a .litematic, .schem, or .schematic blueprint to submit it for staff review or save a draft."
                  actionLabel="Upload Schematic"
                  actionHref="/schematics/upload"
                />
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {filteredUploads.map((sch) => (
                    <SchematicCardLive
                      key={sch.id}
                      schematic={sch}
                      showStatusBadge
                    />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="discussions" className="space-y-4">
              <p className="text-xs text-[#8e98b5]">
                Sample forum preview links (browse live threads in the Forum tab):
              </p>
              {discussionPreviews.map((d) => (
                <DiscussionCard key={d.id} thread={d} />
              ))}
            </TabsContent>

            <TabsContent value="saved" className="space-y-4">
              {favorites.length === 0 ? (
                <EmptyState
                  icon={Bookmark}
                  title="No favorited schematics yet"
                  description="Bookmark useful builds from the Schematic Library to keep them organized here."
                  actionLabel="Browse Schematics"
                  actionHref="/schematics"
                />
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {favorites.map((sch) => (
                    <SchematicCardLive key={sch.id} schematic={sch} />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#f1f3f9]">
                Profile Completion
              </h3>
              <span className="font-mono text-xs font-semibold text-[#a594ff] tabular-nums">
                {completionPercent}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#171a26]">
              <div
                style={{ width: `${completionPercent}%` }}
                className="h-full rounded-full bg-[#6552e8]"
              />
            </div>
            <ul className="space-y-2.5 text-sm">
              {profileChecklist.map((item) => (
                <li key={item.label} className="flex items-center gap-2.5">
                  {item.done ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[#34d399]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="h-4 w-4 shrink-0 text-[#8e98b5]"
                      aria-hidden="true"
                    />
                  )}
                  <span className={item.done ? "text-[#d9e0f2]" : "text-[#8e98b5]"}>
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>
            <div className="pt-2 border-t border-[#242a3f]">
              <Link
                href="/settings/profile"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-[#2d3550] bg-[#171a26] px-4 py-2 text-xs font-semibold text-[#f1f3f9] hover:bg-[#1f2435]"
              >
                Edit Profile Details
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="inline-flex items-center gap-2 text-base font-semibold text-[#f1f3f9]">
                <Bell className="h-4 w-4 text-[#5eb2ff]" aria-hidden="true" />
                <span>Notifications (Sample)</span>
              </h3>
              <Bookmark className="h-4 w-4 text-[#8e98b5]" aria-hidden="true" />
            </div>
            <ul className="divide-y divide-[#242a3f]">
              {notificationsMock.map((n) => (
                <li key={n.id} className="py-3 first:pt-0 last:pb-0">
                  <Link href={n.href} className="block space-y-0.5 group">
                    <p className="text-xs font-semibold text-[#f1f3f9] group-hover:text-[#a594ff]">
                      {n.title}
                    </p>
                    <p className="text-xs text-[#adb6cf]">{n.description}</p>
                    <span className="text-[11px] text-[#8e98b5]">{n.time}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
