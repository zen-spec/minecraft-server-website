import { PageHeader } from "@/components/layout/page-header";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";

export default function DashboardLoading() {
  return (
    <div>
      <PageHeader
        title="Member Dashboard"
        description="Your authenticated Lunex Community workspace, schematic submissions, favorites, and profile completion status."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Dashboard" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10 space-y-6">
        <LoadingSkeleton variant="list" count={2} label="Loading member dashboard..." />
        <LoadingSkeleton variant="cards" count={3} label="Loading submissions..." />
      </div>
    </div>
  );
}
