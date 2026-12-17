import { Skeleton } from "@/components/ui/skeleton";

interface LoadingSkeletonProps {
  variant?: "cards" | "list" | "detail";
  count?: number;
  label?: string;
}

export function LoadingSkeleton({
  variant = "cards",
  count = 3,
  label = "Loading community content...",
}: LoadingSkeletonProps) {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <p className="sr-only">{label}</p>
      {variant === "cards" ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: count }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-[#242a3f] bg-[#11131c] p-4 space-y-3"
            >
              <Skeleton className="aspect-[16/10] w-full" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <div className="flex items-center justify-between pt-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-16" />
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {variant === "list" ? (
        <div className="space-y-3">
          {Array.from({ length: count }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-[#242a3f] bg-[#11131c] p-5 space-y-3"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="h-9 w-9 rounded-lg" />
                <Skeleton className="h-4 w-40" />
              </div>
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>
      ) : null}

      {variant === "detail" ? (
        <div className="space-y-5 rounded-xl border border-[#242a3f] bg-[#11131c] p-6">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="aspect-[16/9] w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      ) : null}
    </div>
  );
}
