"use client";

import { useMemo, useState } from "react";
import { Calculator } from "lucide-react";
import type { LeaderboardCategoryId, LeaderboardTimeframe } from "@/types";
import {
  getLeaderboardEntries,
  leaderboardCategories,
  leaderboardTimeframes,
} from "@/data/leaderboard";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LeaderboardPodium } from "@/components/leaderboard/leaderboard-podium";
import { LeaderboardTable } from "@/components/leaderboard/leaderboard-table";
import { DemoNoticeBanner } from "@/components/shared/demo-notice-banner";

type LeaderboardSortBy =
  | "category-score"
  | "discussions"
  | "helpful-answers"
  | "schematics"
  | "downloads"
  | "showcase-likes";

export function LeaderboardClient() {
  const [activeCategory, setActiveCategory] =
    useState<LeaderboardCategoryId>("most-active");
  const [timeframe, setTimeframe] =
    useState<LeaderboardTimeframe>("all-time");
  const [sortBy, setSortBy] = useState<LeaderboardSortBy>("category-score");

  const currentCategoryMeta =
    leaderboardCategories.find((c) => c.id === activeCategory) ??
    leaderboardCategories[0];

  const baseEntries = useMemo(
    () => getLeaderboardEntries(activeCategory, timeframe),
    [activeCategory, timeframe]
  );

  const displayedEntries = useMemo(() => {
    if (sortBy === "category-score") return baseEntries;

    const sorted = [...baseEntries].sort((a, b) => {
      switch (sortBy) {
        case "discussions":
          return b.breakdown.discussions - a.breakdown.discussions;
        case "helpful-answers":
          return b.breakdown.helpfulAnswers - a.breakdown.helpfulAnswers;
        case "schematics":
          return (
            b.breakdown.schematicsUploaded - a.breakdown.schematicsUploaded
          );
        case "downloads":
          return (
            b.breakdown.schematicDownloads - a.breakdown.schematicDownloads
          );
        case "showcase-likes":
          return b.breakdown.showcaseLikes - a.breakdown.showcaseLikes;
      }
    });

    return sorted.map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
    }));
  }, [baseEntries, sortBy]);

  return (
    <div className="space-y-6">
      <DemoNoticeBanner message="Demo Leaderboard Data: scores, contribution counts, and timeframe splits use centralized sample figures for frontend preview." />

      {/* Category Tabs + Timeframe + Sort Toolbar */}
      <div className="rounded-lg border border-[#242a3d] bg-[#0e1017] p-4 sm:p-5 space-y-4">
        <div
          role="tablist"
          aria-label="Leaderboard ranking categories"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {leaderboardCategories.map((cat) => {
            const active = cat.id === activeCategory;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveCategory(cat.id);
                  setSortBy("category-score");
                }}
                className={`min-h-10 shrink-0 whitespace-nowrap rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#6552e8] bg-[#6552e8] text-white"
                    : "border-[#2a3148] bg-[#141722] text-[#adb6cf] hover:border-[#4b567a] hover:text-[#f1f3f9]"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 border-t border-[#22273a] pt-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <p className="text-sm text-[#d9e0f2]">
              {currentCategoryMeta.description}
            </p>
            <p className="inline-flex items-center gap-1.5 text-xs text-[#8e98b5]">
              <Calculator className="h-3.5 w-3.5 shrink-0 text-[#59a6e8]" aria-hidden="true" />
              <span>{currentCategoryMeta.formulaNote}</span>
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center shrink-0">
            <div
              role="group"
              aria-label="Filter leaderboard by timeframe"
              className="inline-flex rounded-md border border-[#2a3148] bg-[#08090d] p-1"
            >
              {leaderboardTimeframes.map((tf) => {
                const active = tf.id === timeframe;
                return (
                  <button
                    key={tf.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTimeframe(tf.id)}
                    className={`min-h-9 flex-1 sm:flex-none whitespace-nowrap rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[#1c2133] text-[#f1f3f9] border border-[#3b4463]"
                        : "text-[#9ba6c2] hover:text-[#f1f3f9]"
                    }`}
                  >
                    {tf.label}
                  </button>
                );
              })}
            </div>

            <div className="w-full sm:w-48">
              <Select
                value={sortBy}
                onValueChange={(value) => setSortBy(value as LeaderboardSortBy)}
              >
                <SelectTrigger aria-label="Sort leaderboard rows">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="category-score">Sort: Category Score</SelectItem>
                  <SelectItem value="discussions">Sort: Discussions</SelectItem>
                  <SelectItem value="helpful-answers">Sort: Helpful Answers</SelectItem>
                  <SelectItem value="schematics">Sort: Schematics</SelectItem>
                  <SelectItem value="downloads">Sort: Downloads</SelectItem>
                  <SelectItem value="showcase-likes">Sort: Showcase Likes</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      {/* Top 3 Podium */}
      <LeaderboardPodium entries={displayedEntries} />

      {/* Full Rankings Table (Desktop/Tablet) & Compact Cards (Mobile) */}
      <section aria-label="Full leaderboard standings" className="space-y-3">
        <div className="flex items-center justify-between text-xs text-[#8e98b5]">
          <span>
            Full Standings ({displayedEntries.length} members ·{" "}
            {leaderboardTimeframes.find((t) => t.id === timeframe)?.label})
          </span>
          <span>Click any player to inspect profile contributions</span>
        </div>
        <LeaderboardTable entries={displayedEntries} />
      </section>
    </div>
  );
}
