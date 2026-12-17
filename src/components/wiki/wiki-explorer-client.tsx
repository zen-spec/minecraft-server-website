"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Clock, Search } from "lucide-react";
import type { WikiArticle } from "@/types";
import { wikiCategories } from "@/data/categories";
import { getMemberByUsername } from "@/data/members";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";

export function WikiExplorerClient({ articles }: { articles: WikiArticle[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  const featured = useMemo(
    () => articles.filter((a) => a.isFeatured),
    [articles]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((article) => {
      const matchCat = category === "all" || article.category === category;
      const matchSearch =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.summary.toLowerCase().includes(q) ||
        article.sections.some((s) => s.heading.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [articles, search, category]);

  const showFeatured = search.trim() === "" && category === "all";

  return (
    <div className="space-y-10">
      <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-4 sm:p-5 space-y-4">
        <div className="relative max-w-xl">
          <label htmlFor="wiki-search-input" className="sr-only">
            Search wiki documentation
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e98b5]"
            aria-hidden="true"
          />
          <Input
            id="wiki-search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guides: claims, chest shops, Nether hub, Litematica..."
            className="pl-10"
          />
        </div>

        <div
          role="group"
          aria-label="Filter wiki articles by category"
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
            All Topics
          </button>
          {wikiCategories.map((cat) => {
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

      {showFeatured ? (
        <section aria-labelledby="featured-guides-heading" className="space-y-4">
          <h2
            id="featured-guides-heading"
            className="font-display text-xl font-bold text-[#f1f3f9]"
          >
            Featured Guides
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {featured.map((article) => {
              const cat = wikiCategories.find((c) => c.slug === article.category);
              return (
                <article
                  key={article.id}
                  className="flex flex-col justify-between rounded-xl border border-[#2d3550] bg-[#131624] p-5 transition-colors hover:border-[#6552e8]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={cat?.accentTone ?? "violet"}>
                        {cat?.name ?? article.category}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-xs text-[#8e98b5]">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{article.readingTimeMinutes} min</span>
                      </span>
                    </div>
                    <h3 className="mt-3 text-lg font-semibold text-[#f1f3f9]">
                      <Link
                        href={`/wiki/${article.slug}`}
                        className="hover:text-[#a594ff]"
                      >
                        {article.title}
                      </Link>
                    </h3>
                    <p className="mt-2 text-sm text-[#adb6cf]">{article.summary}</p>
                  </div>
                  <p className="mt-4 text-xs text-[#8e98b5]">
                    Updated {article.updatedAt}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="all-articles-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2
            id="all-articles-heading"
            className="font-display text-xl font-bold text-[#f1f3f9]"
          >
            {showFeatured ? "Recently Updated Articles" : `Search Results (${filtered.length})`}
          </h2>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No wiki guides matched your search"
            description="Try searching for claims, chest shops, Nether, or redstone."
            actionLabel="Show All Articles"
            onAction={() => {
              setSearch("");
              setCategory("all");
            }}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((article) => {
              const cat = wikiCategories.find((c) => c.slug === article.category);
              const author = getMemberByUsername(article.authorUsername);
              return (
                <article
                  key={article.id}
                  className="rounded-xl border border-[#242a3f] bg-[#11131c] p-5 transition-colors hover:border-[#3c4669]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone={cat?.accentTone ?? "slate"}>
                      {cat?.name ?? article.category}
                    </Badge>
                    <span className="inline-flex items-center gap-1 text-xs text-[#8e98b5]">
                      <BookOpen className="h-3.5 w-3.5 text-[#5eb2ff]" aria-hidden="true" />
                      <span>{article.readingTimeMinutes} min read</span>
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-[#f1f3f9]">
                    <Link
                      href={`/wiki/${article.slug}`}
                      className="hover:text-[#a594ff]"
                    >
                      {article.title}
                    </Link>
                  </h3>
                  <p className="mt-1.5 text-sm text-[#adb6cf]">{article.summary}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-[#242a3f] pt-3 text-xs text-[#8e98b5]">
                    <span>Maintained by {author.displayName}</span>
                    <span>Updated {article.updatedAt}</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
