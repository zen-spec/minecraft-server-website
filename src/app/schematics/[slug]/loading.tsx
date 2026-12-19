import { LoadingSkeleton } from "@/components/shared/loading-skeleton";

export default function SchematicDetailLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <LoadingSkeleton variant="detail" label="Loading schematic preview..." />
        </div>
        <aside className="lg:col-span-4">
          <LoadingSkeleton variant="list" count={2} label="Loading schematic metadata..." />
        </aside>
      </div>
    </div>
  );
}
