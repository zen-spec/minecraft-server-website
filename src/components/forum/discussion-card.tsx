import Link from "next/link";
import { Heart, MessageSquare, Pin } from "lucide-react";
import type { DiscussionThread } from "@/types";
import { getMemberByUsername } from "@/data/members";
import { UserAvatar } from "@/components/shared/user-avatar";
import { DiscussionCategory } from "@/components/forum/discussion-category";
import { cn } from "@/lib/utils";

interface DiscussionCardProps {
  thread: DiscussionThread;
  compact?: boolean;
}

export function DiscussionCard({ thread, compact = false }: DiscussionCardProps) {
  const author = getMemberByUsername(thread.authorUsername);

  return (
    <article
      className={cn(
        "group rounded-lg border border-[#242a3d] bg-[#0e1017] p-5 transition-colors hover:border-[#3b4463] hover:bg-[#121520]",
        thread.isPinned && "border-l-2 border-l-[#e0a83e]"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <DiscussionCategory slug={thread.category} />
          {thread.isPinned ? (
            <span className="inline-flex items-center gap-1 rounded border border-[#6e521e] bg-[#211a0e] px-2 py-0.5 text-[11px] font-semibold text-[#fcd374]">
              <Pin className="h-3 w-3" aria-hidden="true" />
              <span>Pinned</span>
            </span>
          ) : null}
        </div>
        <span className="font-mono text-xs text-[#8e98b5]">
          {thread.lastActivity}
        </span>
      </div>

      <h3 className="mt-3 max-w-[68ch] text-lg font-semibold leading-snug text-[#f1f3f9]">
        <Link
          href={`/forum/${thread.slug}`}
          className="transition-colors hover:text-[#a799ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a799ff]"
        >
          {thread.title}
        </Link>
      </h3>

      {!compact ? (
        <p className="mt-2 max-w-[72ch] text-sm leading-relaxed text-[#adb6cf] line-clamp-2">
          {thread.excerpt}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#22273a] pt-3.5 text-xs text-[#adb6cf]">
        <Link
          href={`/members/${author.username}`}
          className="inline-flex items-center gap-2 rounded py-0.5 hover:text-[#f1f3f9]"
        >
          <UserAvatar
            username={author.username}
            displayName={author.displayName}
            color={author.avatarColor}
            size="sm"
          />
          <span className="font-medium text-[#f1f3f9]">{author.displayName}</span>
          <span className="font-mono text-[#8e98b5]">{author.minecraftIgn}</span>
        </Link>

        <div className="flex items-center gap-4 font-mono tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-[#adb6cf]">
            <MessageSquare className="h-3.5 w-3.5 text-[#59a6e8]" aria-hidden="true" />
            <span>{thread.replyCount}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#adb6cf]">
            <Heart className="h-3.5 w-3.5 text-[#9ba6c2]" aria-hidden="true" />
            <span>{thread.likeCount}</span>
          </span>
        </div>
      </div>
    </article>
  );
}
