import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { CreateThreadClient } from "@/features/forum/components/create-thread-client";
import { loadForumCreateData } from "@/features/forum/queries/forum-queries";
import { ForumRepositoryError } from "@/server/dal/forum-errors";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create Discussion",
  description: "Start a new topic in the Lunex Community forum.",
};

export default async function CreateThreadPage() {
  let data: Awaited<ReturnType<typeof loadForumCreateData>> | null = null;
  let errorDescription: string | null = null;

  try {
    data = await loadForumCreateData();
  } catch (err) {
    errorDescription =
      err instanceof ForumRepositoryError
        ? err.message
        : "Unable to load the discussion editor right now.";
  }

  if (data && !data.user) {
    redirect("/login");
  }

  return (
    <div>
      <PageHeader
        title="Start a Discussion"
        description="Write a question, suggestion, recruitment post, or build update for LunexSMP players."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Forum", href: "/forum" },
          { label: "Create Discussion" },
        ]}
      />
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {data ? (
          <CreateThreadClient categories={data.categories} />
        ) : (
          <ErrorState
            title="Discussion editor unavailable"
            description={errorDescription ?? undefined}
          />
        )}
      </div>
    </div>
  );
}
