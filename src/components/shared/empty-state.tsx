import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  actionLabel,
  actionHref,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-[#242a3f] bg-[#11131c] px-6 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-[#2f3754] bg-[#171a26] text-[#a594ff]">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-[#f1f3f9]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#adb6cf]">{description}</p>
      {actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg border border-[#55628c] bg-[#171a26] px-4 py-2 text-sm font-semibold text-[#f1f3f9] transition-colors hover:bg-[#1f2435]"
        >
          {actionLabel}
        </Link>
      ) : null}
      {actionLabel && onAction && !actionHref ? (
        <Button onClick={onAction} variant="secondary" className="mt-5">
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
