"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, MessageCircle } from "lucide-react";
import type { ShowcaseItem } from "@/types";
import { showcaseCategories } from "@/data/categories";
import { getMemberByUsername } from "@/data/members";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/shared/user-avatar";

interface ShowcaseCardProps {
  item: ShowcaseItem;
  liked?: boolean;
  onToggleLike?: (id: string) => void;
  onOpenDetail?: (item: ShowcaseItem) => void;
}

export function ShowcaseCard({
  item,
  liked = false,
  onToggleLike,
  onOpenDetail,
}: ShowcaseCardProps) {
  const author = getMemberByUsername(item.authorUsername);
  const category = showcaseCategories.find((c) => c.slug === item.category);

  const aspectClass =
    item.aspectRatio === "portrait"
      ? "aspect-[4/5]"
      : item.aspectRatio === "square"
        ? "aspect-square"
        : "aspect-[16/10]";

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#242a3f] bg-[#11131c] transition-colors hover:border-[#3c4669]">
      <div className="relative overflow-hidden bg-[#0d1018]">
        <button
          type="button"
          onClick={() => onOpenDetail?.(item)}
          className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a594ff]"
          aria-label={`Inspect build showcase: ${item.title}`}
        >
          <div className={`relative w-full ${aspectClass}`}>
            <Image
              src={item.image}
              alt={item.title}
              width={640}
              height={400}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </div>
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <Badge tone={category?.accentTone ?? "slate"}>
              {category?.name ?? item.category}
            </Badge>
            <span className="font-mono text-xs text-[#8e98b5]">
              {item.minecraftVersion}
            </span>
          </div>

          <h3 className="mt-2.5 text-base font-semibold text-[#f1f3f9]">
            <button
              type="button"
              onClick={() => onOpenDetail?.(item)}
              className="text-left transition-colors hover:text-[#a594ff]"
            >
              {item.title}
            </button>
          </h3>

          <p className="mt-1.5 text-sm text-[#adb6cf] line-clamp-2">
            {item.description}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#242a3f] pt-3 text-xs">
          <Link
            href={`/members/${author.username}`}
            className="inline-flex items-center gap-2 text-[#adb6cf] hover:text-[#f1f3f9] min-w-0"
          >
            <UserAvatar
              username={author.username}
              displayName={author.displayName}
              color={author.avatarColor}
              size="sm"
            />
            <span className="truncate font-medium text-[#f1f3f9]">
              {author.displayName}
            </span>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleLike?.(item.id)}
              aria-pressed={liked}
              aria-label={`Like ${item.title}`}
              className={`inline-flex min-h-9 items-center gap-1 rounded-md border px-2.5 py-1 font-medium transition-colors tabular-nums ${
                liked
                  ? "border-[#6552e8] bg-[#1c183b] text-[#c5baff]"
                  : "border-[#2d3550] bg-[#171a26] text-[#adb6cf] hover:text-[#f1f3f9]"
              }`}
            >
              <Heart className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{item.likes + (liked ? 1 : 0)}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenDetail?.(item)}
              aria-label={`View ${item.commentCount} comments on ${item.title}`}
              className="inline-flex min-h-9 items-center gap-1 rounded-md border border-[#2d3550] bg-[#171a26] px-2.5 py-1 text-[#adb6cf] hover:text-[#f1f3f9] tabular-nums"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{item.commentCount}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
