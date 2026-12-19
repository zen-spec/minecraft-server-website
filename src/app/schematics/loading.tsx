import { PageHeader } from "@/components/layout/page-header";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";

export default function SchematicsLoading() {
  return (
    <div>
      <PageHeader
        title="Schematic Library"
        description="Discover survival bases, TPS-friendly iron farms, automated storage halls, and Spawn shop templates."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Schematics" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <LoadingSkeleton variant="cards" count={6} label="Loading schematics..." />
      </div>
    </div>
  );
}
