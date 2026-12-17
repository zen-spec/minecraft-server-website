import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface DemoNoticeBannerProps {
  message: string;
  compact?: boolean;
  className?: string;
}

export function DemoNoticeBanner({
  message,
  compact = false,
  className,
}: DemoNoticeBannerProps) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-lg border border-[#2f3b5c] bg-[#131828] text-[#c3cbe0]",
        compact ? "px-3 py-2 text-xs" : "px-4 py-3 text-sm",
        className
      )}
    >
      <Info
        className="mt-0.5 h-4 w-4 shrink-0 text-[#5eb2ff]"
        aria-hidden="true"
      />
      <span className="min-w-0 [overflow-wrap:anywhere]">{message}</span>
    </div>
  );
}
