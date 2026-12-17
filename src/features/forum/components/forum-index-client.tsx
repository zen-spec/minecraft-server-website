"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  MessageSquarePlus,
  Search,
  ShieldAlert,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { ForumThreadCard } from "@/features/forum/components/forum-thread-card";
import type {
  ForumCategoryItem,
  ForumSortOption,
  PaginatedThreadsResult,
} from "@/features/forum/types/forum";

interface ForumIndexClientProps {
  categories: ForumCategoryItem[];
  threadsResult: PaginatedThreadsResult;
  initialSearch: string;
  initialCategory: string;
  initialSort: ForumSortOption;
  isAuthenticated: boolean;
  isStaff: boolean;
}

export function ForumIndexClient({
  categories,
  threadsResult,
  initialSearch,
  initialCategory,
  initialSort,
  isAuthenticated,
  isStaff,
}: ForumIndexClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchValue, setSearchValue] = useState(initialSearch);

  function pushQuery(next: {
    search?: string;
    category?: string;
    sort?: ForumSortOption;
    page?: number;
  }) {
    const q = (next.search ?? searchValue).trim();
    const cat = next.category ?? initialCategory;
    const sort = next.sort ?? initialSort;
    const page = next.page ?? 1;

    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (cat && cat !== "all") params.set("category", cat);
    if (sort && sort !== "latest") params.set("sort", sort);
    if (page > 1) params.set("page", String(page));

    const queryString = params.toString();
    startTransition(() => {
      router.push(queryString ? `/forum?${queryString}` : "/forum");
    });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    pushQuery({ search: searchValue, page: 1 });
  }

  function resetFilters() {
    setSearchValue("");
    startTransition(() => {
      router.push("/forum");
    });
  }

  const { items, totalCount, page, totalPages } = threadsResult;
  const hasFilters = Boolean(initialSearch || initialCategory !== "all");

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-[#242a3d] bg-[#0e1017] p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-0">
            <label htmlFor="forum-search-input" className="sr-only">
              Search forum discussions
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e98b5]"
              aria-hidden="true"
            />
            <Input
              id="forum-search-input"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search discussions by title or topic (press Enter)..."
              className="pl-10 pr-20 bg-[#141722] border-[#323a54]"
            />
            <button
              type="submit"
              disabled={isPending}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md border border-[#323a54] bg-[#1b2030] px-2.5 py-1 text-xs font-medium text-[#d9e0f2] hover:bg-[#242b40]"
            >
              Search
            </button>
          </form>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center shrink-0">
            <div className="w-full sm:w-52">
              <Select
                value={initialSort}
                onValueChange={(value) =>
                  pushQuery({ sort: value as ForumSortOption, page: 1 })
                }
              >
                <SelectTrigger aria-label="Sort discussions">
                  <SelectValue placeholder="Sort discussions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="latest">Latest Activity</SelectItem>
                  <SelectItem value="popular">Popular</SelectItem>
                  <SelectItem value="most-replied">Most Replied</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {isStaff ? (
              <Link
                href="/forum/moderation"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#3b4463] bg-[#141722] px-3.5 py-2 text-sm font-semibold text-[#f1f3f9] transition-colors hover:bg-[#1c2131]"
              >
                <ShieldAlert className="h-4 w-4 text-[#fcd374]" aria-hidden="true" />
                <span>Moderation</span>
              </Link>
            ) : null}

            <Link
              href={isAuthenticated ? "/forum/create" : "/login"}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#6552e8] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#7563f2]"
            >
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
              <span>Create Discussion</span>
            </Link>
          </div>
        </div>

        <div className="mt-4 border-t border-[#22273a] pt-4">
          <div
            role="group"
            aria-label="Filter discussions by category"
            className="flex items-center gap-2 overflow-x-auto pb-1"
          >
            <button
              type="button"
              onClick={() => pushQuery({ category: "all", page: 1 })}
              aria-pressed={initialCategory === "all"}
              className={`min-h-9 shrink-0 whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                initialCategory === "all"
                  ? "border-[#6552e8] bg-[#6552e8] text-white"
                  : "border-[#2a3148] bg-[#141722] text-[#adb6cf] hover:border-[#4b567a] hover:text-[#f1f3f9]"
              }`}
            >
              All Boards
            </button>
            {categories.map((cat) => {
              const active = initialCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => pushQuery({ category: cat.slug, page: 1 })}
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
      </div>

      <div className="flex items-center justify-between text-xs text-[#8e98b5]">
        <span>
          {isPending
            ? "Updating discussions..."
            : `Showing ${items.length} of ${totalCount} discussions`}
        </span>
        {hasFilters ? (
          <button
            type="button"
            onClick={resetFilters}
            className="font-semibold text-[#a799ff] hover:underline"
          >
            Clear filters
          </button>
        ) : null}
      </div>

      {items.length === 0 ? (
        hasFilters ? (
          <EmptyState
            title="No matching discussions found"
            description="Try clearing your search term or switching to another discussion board."
            actionLabel="Reset Filters"
            onAction={resetFilters}
          />
        ) : (
          <EmptyState
            title="No discussions yet"
            description="Be the first LunexSMP member to start a thread on this board."
            actionLabel={isAuthenticated ? "Start a Discussion" : "Log in to Post"}
            actionHref={isAuthenticated ? "/forum/create" : "/login"}
          />
        )
      ) : (
        <div className="space-y-4">
          {items.map((thread) => (
            <ForumThreadCard key={thread.id} thread={thread} />
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <nav
          aria-label="Forum pagination"
          className="flex items-center justify-between border-t border-[#242a3d] pt-5"
        >
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1 || isPending}
            onClick={() => pushQuery({ page: Math.max(1, page - 1) })}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Previous</span>
          </Button>
          <span className="text-xs font-medium text-[#adb6cf] tabular-nums">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= totalPages || isPending}
            onClick={() => pushQuery({ page: Math.min(totalPages, page + 1) })}
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </nav>
      ) : null}
    </div>
  );
}
