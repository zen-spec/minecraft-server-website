import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { ForumIndexClient } from "@/features/forum/components/forum-index-client";
import { loadForumIndexData } from "@/features/forum/queries/forum-queries";
import { forumListQuerySchema } from "@/features/forum/schemas/forum-schemas";
import type { ForumSortOption } from "@/features/forum/types/forum";
import { ForumRepositoryError } from "@/server/dal/forum-errors";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Community Forum",
  description:
    "Discuss LunexSMP survival builds, redstone farms, suggestions, and cross-play support.",
};

interface ForumPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    sort?: string;
    page?: string;
  }>;
}

async function ForumContent({
  query,
}: {
  query: {
    search: string;
    categorySlug: string;
    sort: ForumSortOption;
    page: number;
  };
}) {
  try {
    const data = await loadForumIndexData({
      search: query.search,
      categorySlug: query.categorySlug,
      sort: query.sort,
      page: query.page,
    });

    return (
      <ForumIndexClient
        categories={data.categories}
        threadsResult={data.threadsResult}
        initialSearch={query.search}
        initialCategory={query.categorySlug}
        initialSort={query.sort}
        isAuthenticated={data.isAuthenticated}
        isStaff={data.isStaff}
      />
    );
  } catch (err) {
    const isSchemaMissing =
      err instanceof ForumRepositoryError && err.code === "SCHEMA_MISSING";
    const description = isSchemaMissing
      ? "The forum database migration has not been applied to this environment yet. Apply migration 20261216000003_forum_system.sql to activate live discussions."
      : err instanceof ForumRepositoryError
        ? err.message
        : "Unable to load community discussions right now. Please refresh or try again shortly.";

    return (
      <ErrorState
        title={
          isSchemaMissing
            ? "Forum database setup pending"
            : "Unable to load discussions"
        }
        description={description}
      />
    );
  }
}

export default async function ForumPage({ searchParams }: ForumPageProps) {
  const rawParams = await searchParams;
  const parsed = forumListQuerySchema.safeParse({
    search: typeof rawParams.q === "string" ? rawParams.q : "",
    categorySlug:
      typeof rawParams.category === "string" ? rawParams.category : "all",
    sort: typeof rawParams.sort === "string" ? rawParams.sort : "latest",
    page: rawParams.page ?? 1,
  });

  const query = parsed.success
    ? parsed.data
    : {
        search: "",
        categorySlug: "all",
        sort: "latest" as const,
        page: 1,
      };

  const suspenseKey = `${query.search}|${query.categorySlug}|${query.sort}|${query.page}`;

  return (
    <div>
      <PageHeader
        title="Community Forum"
        description="Ask survival questions, propose server improvements, coordinate builds, and troubleshoot Bedrock or Java setups."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Forum" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <Suspense
          key={suspenseKey}
          fallback={
            <LoadingSkeleton
              variant="list"
              count={5}
              label="Loading discussions..."
            />
          }
        >
          <ForumContent query={query} />
        </Suspense>
      </div>
    </div>
  );
}
