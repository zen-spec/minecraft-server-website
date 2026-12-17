import Link from "next/link";
import { Award, Crown, Medal } from "lucide-react";
import type { LeaderboardEntry } from "@/types";
import { getMemberByUsername } from "@/data/members";
import { formatNumber } from "@/lib/utils";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface PodiumSlotConfig {
  rankLabel: string;
  orderClass: string;
  cardClass: string;
  rankColorClass: string;
  badgeTone: "amber" | "slate" | "blue";
  elevationClass: string;
}

const slotConfig: Record<1 | 2 | 3, PodiumSlotConfig> = {
  1: {
    rankLabel: "#1",
    orderClass: "order-1 md:order-2",
    cardClass:
      "border-[#856726] border-t-2 border-t-[#e0b44c] bg-[#12141e]",
    rankColorClass: "text-[#fcd374]",
    badgeTone: "amber",
    elevationClass: "md:-mt-2",
  },
  2: {
    rankLabel: "#2",
    orderClass: "order-2 md:order-1",
    cardClass:
      "border-[#56627d] border-t-2 border-t-[#b8c4de] bg-[#0e1017]",
    rankColorClass: "text-[#d9e0f2]",
    badgeTone: "slate",
    elevationClass: "md:mt-2",
  },
  3: {
    rankLabel: "#3",
    orderClass: "order-3 md:order-3",
    cardClass:
      "border-[#734f3b] border-t-2 border-t-[#c98863] bg-[#0e1017]",
    rankColorClass: "text-[#e3a681]",
    badgeTone: "slate",
    elevationClass: "md:mt-2",
  },
};

export function LeaderboardPodium({ entries }: { entries: LeaderboardEntry[] }) {
  const topThree = entries.slice(0, 3);
  if (topThree.length === 0) return null;

  return (
    <section aria-label="Top three ranked players">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:items-stretch">
        {topThree.map((entry, idx) => {
          const position = (idx + 1) as 1 | 2 | 3;
          const cfg = slotConfig[position];
          const member = getMemberByUsername(entry.username);

          return (
            <article
              key={`${entry.username}-${position}`}
              className={cn(
                "flex flex-col justify-between rounded-lg border p-4 sm:p-5 transition-colors hover:bg-[#151824]",
                cfg.orderClass,
                cfg.cardClass,
                cfg.elevationClass
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 font-display text-sm font-bold tabular-nums",
                      cfg.rankColorClass
                    )}
                  >
                    {position === 1 ? (
                      <Crown className="h-4 w-4" aria-hidden="true" />
                    ) : position === 2 ? (
                      <Medal className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Award className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{cfg.rankLabel}</span>
                  </span>

                  <Badge tone={cfg.badgeTone}>{entry.badge}</Badge>
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <UserAvatar
                    username={entry.username}
                    displayName={member.displayName}
                    color={member.avatarColor}
                    size={position === 1 ? "lg" : "md"}
                  />
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold text-[#f1f3f9]">
                      <Link
                        href={`/members/${entry.username}`}
                        className="hover:text-[#a799ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a799ff]"
                      >
                        {member.displayName}
                      </Link>
                    </h3>
                    <p className="truncate font-mono text-xs text-[#8e98b5]">
                      @{entry.username} · {entry.minecraftIgn}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-baseline justify-between gap-2 border-t border-[#22273a] pt-3">
                <span className="text-xs text-[#9ba6c2]">
                  {entry.breakdown.discussions} threads ·{" "}
                  {entry.breakdown.schematicsUploaded} schematics
                </span>
                <div className="text-right shrink-0 tabular-nums">
                  <span className="font-display text-xl font-bold text-[#f1f3f9]">
                    {formatNumber(entry.score)}
                  </span>
                  <span className="ml-1 text-[11px] text-[#8e98b5]">
                    {entry.scoreLabel}
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
