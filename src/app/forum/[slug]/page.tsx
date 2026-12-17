import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { ThreadDetailClient } from "@/features/forum/components/thread-detail-client";
import { loadThreadDetailData } from "@/features/forum/queries/forum-queries";
import { extractPlainTextExcerpt } from "@/features/forum/utils/safe-markdown";
import { ForumRepositoryError } from "@/server/dal/forum-errors";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  try {
    const data = await loadThreadDetailData(slug);
    if (!data) {
      return { title: "Discussion Not Found" };
    }
    return {
      title: data.thread.title,
      description: extractPlainTextExcerpt(data.thread.content, 160),
    };
  } catch {
    return { title: "Community Discussion" };
  }
}

export default async function ThreadDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let data: Awaited<ReturnType<typeof loadThreadDetailData>> = null;
  let errorDescription: string | null = null;

  try {
    data = await loadThreadDetailData(slug);
  } catch (err) {
    errorDescription =
      err instanceof ForumRepositoryError
        ? err.message
        : "Unable to load this discussion right now.";
  }

  if (errorDescription) {
    return (
      <div>
        <PageHeader
          title="Community Discussion"
          description="View thread details and replies."
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: "Forum", href: "/forum" },
            { label: "Discussion" },
          ]}
        />
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          <ErrorState title="Discussion unavailable" description={errorDescription} />
        </div>
      </div>
    );
  }

  if (!data) {
    notFound();
  }

  return (
    <ThreadDetailClient
      thread={data.thread}
      posts={data.posts}
      relatedDiscussions={data.related}
      categories={data.categories}
      currentUserId={data.currentUser?.id ?? null}
      staffRole={data.staffRole}
    />
  );
}
