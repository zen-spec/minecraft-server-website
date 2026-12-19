import { PageHeader } from "@/components/layout/page-header";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";

export default function ForumLoading() {
  return (
    <div>
      <PageHeader
        title="Community Forum"
        description="Ask survival questions, propose server improvements, coordinate builds, and troubleshoot Bedrock or Java setups."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Forum" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <LoadingSkeleton variant="list" count={5} label="Loading discussions..." />
      </div>
    </div>
  );
}
