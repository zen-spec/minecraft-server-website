import Link from "next/link";
import { Eye, Heart, Lock, MessageSquare, Pin } from "lucide-react";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { ForumCategoryBadge } from "@/features/forum/components/forum-category-badge";
import type { ForumThreadSummary } from "@/features/forum/types/forum";
import { cn } from "@/lib/utils";

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function ForumThreadCard({ thread }: { thread: ForumThreadSummary }) {
  return (
    <article
      className={cn(
        "group rounded-lg border border-[#242a3d] bg-[#0e1017] p-5 transition-colors hover:border-[#3b4463] hover:bg-[#121520]",
        thread.isPinned && "border-l-2 border-l-[#e0a83e]"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <ForumCategoryBadge category={thread.category} />
          {thread.isPinned ? (
            <span className="inline-flex items-center gap-1 rounded border border-[#6e521e] bg-[#211a0e] px-2 py-0.5 text-[11px] font-semibold text-[#fcd374]">
              <Pin className="h-3 w-3" aria-hidden="true" />
              <span>Pinned</span>
            </span>
          ) : null}
          {thread.isLocked ? (
            <span className="inline-flex items-center gap-1 rounded border border-[#3a425e] bg-[#141722] px-2 py-0.5 text-[11px] font-semibold text-[#adb6cf]">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Locked</span>
            </span>
          ) : null}
          {thread.status !== "published" ? (
            <Badge tone="rose">{thread.status}</Badge>
          ) : null}
        </div>
        <time
          dateTime={thread.lastActivityAt}
          className="font-mono text-xs text-[#8e98b5]"
        >
          {formatShortDate(thread.lastActivityAt)}
        </time>
      </div>

      <h3 className="mt-3 max-w-[68ch] text-lg font-semibold leading-snug text-[#f1f3f9]">
        <Link
          href={`/forum/${thread.slug}`}
          className="transition-colors hover:text-[#a799ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a799ff]"
        >
          {thread.title}
        </Link>
      </h3>

      <p className="mt-2 max-w-[72ch] text-sm leading-relaxed text-[#adb6cf] line-clamp-2">
        {thread.excerpt}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#22273a] pt-3.5 text-xs text-[#adb6cf]">
        <Link
          href={`/members/${thread.author.username}`}
          prefetch={false}
          className="inline-flex items-center gap-2 rounded py-0.5 hover:text-[#f1f3f9]"
        >
          <UserAvatar
            username={thread.author.username}
            displayName={thread.author.displayName}
            avatarUrl={thread.author.avatarUrl}
            size="sm"
          />
          <span className="font-medium text-[#f1f3f9]">
            {thread.author.displayName}
          </span>
          {thread.author.minecraftIgn ? (
            <span className="font-mono text-[#8e98b5]">
              {thread.author.minecraftIgn}
            </span>
          ) : null}
        </Link>

        <div className="flex items-center gap-4 font-mono tabular-nums">
          <span
            className="inline-flex items-center gap-1.5 text-[#8e98b5]"
            title="Views"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{thread.viewCount}</span>
          </span>
          <span
            className="inline-flex items-center gap-1.5 text-[#adb6cf]"
            title="Replies"
          >
            <MessageSquare className="h-3.5 w-3.5 text-[#59a6e8]" aria-hidden="true" />
            <span>{thread.replyCount}</span>
          </span>
          <span
            className="inline-flex items-center gap-1.5 text-[#adb6cf]"
            title="Reactions"
          >
            <Heart className="h-3.5 w-3.5 text-[#9ba6c2]" aria-hidden="true" />
            <span>{thread.reactionCount}</span>
          </span>
        </div>
      </div>
    </article>
  );
}
