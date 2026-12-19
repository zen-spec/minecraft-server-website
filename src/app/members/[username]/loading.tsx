import { LoadingSkeleton } from "@/components/shared/loading-skeleton";

export default function MemberProfileLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10 space-y-8">
      <LoadingSkeleton variant="detail" label="Loading member profile..." />
      <LoadingSkeleton variant="cards" count={3} label="Loading member creations..." />
    </div>
  );
}
