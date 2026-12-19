import { LoadingSkeleton } from "@/components/shared/loading-skeleton";

export default function ThreadDetailLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-6">
          <LoadingSkeleton variant="detail" label="Loading discussion thread..." />
          <LoadingSkeleton variant="list" count={3} label="Loading replies..." />
        </div>
        <aside className="lg:col-span-4">
          <LoadingSkeleton variant="list" count={2} label="Loading related topics..." />
        </aside>
      </div>
    </div>
  );
}
