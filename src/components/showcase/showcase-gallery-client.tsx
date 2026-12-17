"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, MapPin, Search } from "lucide-react";
import { toast } from "sonner";
import type { ShowcaseItem } from "@/types";
import { showcaseCategories } from "@/data/categories";
import { getMemberByUsername } from "@/data/members";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ShowcaseCard } from "@/components/showcase/showcase-card";
import { EmptyState } from "@/components/shared/empty-state";
import { UserAvatar } from "@/components/shared/user-avatar";

export function ShowcaseGalleryClient({ items }: { items: ShowcaseItem[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [activeItem, setActiveItem] = useState<ShowcaseItem | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchCat = category === "all" || item.category === category;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.authorUsername.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [items, search, category]);

  function toggleLike(id: string) {
    setLikedIds((prev) => {
      const exists = prev.includes(id);
      toast.success(
        exists ? "Removed showcase appreciation" : "Liked build showcase"
      );
      return exists ? prev.filter((item) => item !== id) : [...prev, id];
    });
  }

  const activeAuthor = activeItem
    ? getMemberByUsername(activeItem.authorUsername)
    : null;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-4 sm:p-5 space-y-4">
        <div className="relative max-w-md">
          <label htmlFor="showcase-search" className="sr-only">
            Search build showcases
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e98b5]"
            aria-hidden="true"
          />
          <Input
            id="showcase-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search showcase builds or creators..."
            className="pl-10"
          />
        </div>

        <div
          role="group"
          aria-label="Filter showcases by category"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          <button
            type="button"
            onClick={() => setCategory("all")}
            aria-pressed={category === "all"}
            className={`min-h-9 shrink-0 whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
              category === "all"
                ? "border-[#6552e8] bg-[#6552e8] text-white"
                : "border-[#2a3148] bg-[#141722] text-[#adb6cf] hover:border-[#4b567a] hover:text-[#f1f3f9]"
            }`}
          >
            All Builds
          </button>
          {showcaseCategories.map((cat) => {
            const active = category === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setCategory(cat.slug)}
                aria-pressed={active}
                className={`min-h-9 shrink-0 whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#6552e8] bg-[#6552e8] text-white"
                    : "border-[#2a3148] bg-[#141722] text-[#adb6cf] hover:border-[#4b567a] hover:text-[#f1f3f9]"
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No builds match your filters"
          description="Clear the search query or pick another category to see community creations."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearch("");
            setCategory("all");
          }}
        />
      ) : (
        <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
          {filtered.map((item) => (
            <div key={item.id} className="mb-5 break-inside-avoid">
              <ShowcaseCard
                item={item}
                liked={likedIds.includes(item.id)}
                onToggleLike={toggleLike}
                onOpenDetail={setActiveItem}
              />
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={Boolean(activeItem)}
        onOpenChange={(open) => {
          if (!open) setActiveItem(null);
        }}
      >
        {activeItem && activeAuthor ? (
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="violet">
                  {showcaseCategories.find((c) => c.slug === activeItem.category)
                    ?.name ?? activeItem.category}
                </Badge>
                <span className="font-mono text-xs text-[#8e98b5]">
                  MC {activeItem.minecraftVersion}
                </span>
              </div>
              <DialogTitle className="mt-2 font-display text-2xl">
                {activeItem.title}
              </DialogTitle>
              <DialogDescription>{activeItem.description}</DialogDescription>
            </DialogHeader>

            <div className="mt-4 overflow-hidden rounded-xl border border-[#242a3f] bg-[#0d1018]">
              <Image
                src={activeItem.image}
                alt={activeItem.title}
                width={800}
                height={500}
                className="aspect-[16/10] w-full object-cover"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y border-[#242a3f] py-3">
              <Link
                href={`/members/${activeAuthor.username}`}
                className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#f1f3f9] hover:text-[#a594ff]"
              >
                <UserAvatar
                  username={activeAuthor.username}
                  displayName={activeAuthor.displayName}
                  color={activeAuthor.avatarColor}
                  size="sm"
                />
                <span>
                  {activeAuthor.displayName} ({activeAuthor.minecraftIgn})
                </span>
              </Link>

              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#5eb2ff]">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{activeItem.buildCoords}</span>
                </span>
                <Button
                  size="sm"
                  variant={likedIds.includes(activeItem.id) ? "default" : "secondary"}
                  onClick={() => toggleLike(activeItem.id)}
                >
                  <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="tabular-nums">
                    {activeItem.likes + (likedIds.includes(activeItem.id) ? 1 : 0)}
                  </span>
                </Button>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              <h3 className="text-sm font-semibold text-[#f1f3f9]">
                Comments ({activeItem.comments.length})
              </h3>
              {activeItem.comments.length === 0 ? (
                <p className="text-xs text-[#8e98b5]">
                  No sample comments posted on this showcase yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {activeItem.comments.map((c) => {
                    const commenter = getMemberByUsername(c.authorUsername);
                    return (
                      <li
                        key={c.id}
                        className="rounded-lg border border-[#242a3f] bg-[#171a26] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#f1f3f9]">
                            {commenter.displayName}
                          </span>
                          <span className="text-[#8e98b5]">{c.createdAt}</span>
                        </div>
                        <p className="mt-1 text-[#d9e0f2]">{c.text}</p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  );
}
