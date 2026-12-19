import { PageHeader } from "@/components/layout/page-header";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";

export default function SchematicModerationLoading() {
  return (
    <div>
      <PageHeader
        title="Schematic Moderation"
        description="Approve pending blueprints, review version updates, handle reports, and inspect the audit trail."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Schematics", href: "/schematics" },
          { label: "Moderation" },
        ]}
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <LoadingSkeleton variant="list" count={4} label="Loading schematic queue..." />
      </div>
    </div>
  );
}
