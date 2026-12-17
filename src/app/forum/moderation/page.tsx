import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { ForumModerationClient } from "@/features/forum/components/forum-moderation-client";
import { loadForumModerationData } from "@/features/forum/queries/forum-queries";
import { ForumRepositoryError } from "@/server/dal/forum-errors";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Forum Moderation",
  description: "Staff report review queue, category controls, and moderation audit log.",
};

export default async function ForumModerationPage() {
  let data: Awaited<ReturnType<typeof loadForumModerationData>> | null = null;
  let errorDescription: string | null = null;

  try {
    data = await loadForumModerationData();
  } catch (err) {
    errorDescription =
      err instanceof ForumRepositoryError
        ? err.message
        : "Unable to load moderation tools right now.";
  }

  if (data && !data.authorized) {
    redirect("/forum");
  }

  return (
    <div>
      <PageHeader
        title="Forum Moderation"
        description="Review reported threads and replies, manage active categories, and inspect the append-only moderation log."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Forum", href: "/forum" },
          { label: "Moderation" },
        ]}
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {data && data.authorized ? (
          <ForumModerationClient
            staffRole={data.staffRole}
            reports={data.reports}
            logs={data.logs}
            categories={data.categories}
          />
        ) : (
          <ErrorState
            title="Moderation queue unavailable"
            description={errorDescription ?? undefined}
          />
        )}
      </div>
    </div>
  );
}
