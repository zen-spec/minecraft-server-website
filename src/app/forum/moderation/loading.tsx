import { PageHeader } from "@/components/layout/page-header";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";

export default function ForumModerationLoading() {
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
        <LoadingSkeleton variant="list" count={4} label="Loading moderation queue..." />
      </div>
    </div>
  );
}
