import Link from "next/link";
import { Award, Crown, Medal } from "lucide-react";
import type { LeaderboardEntry } from "@/types";
import { getMemberByUsername } from "@/data/members";
import { formatCompactNumber, formatNumber } from "@/lib/utils";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";

function RankMarker({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="inline-flex items-center gap-1.5 font-display font-bold text-[#fcd374] tabular-nums">
        <Crown className="h-4 w-4" aria-hidden="true" />
        <span>#1</span>
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex items-center gap-1.5 font-display font-bold text-[#d9e0f2] tabular-nums">
        <Medal className="h-4 w-4" aria-hidden="true" />
        <span>#2</span>
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex items-center gap-1.5 font-display font-bold text-[#e3a681] tabular-nums">
        <Award className="h-4 w-4" aria-hidden="true" />
        <span>#3</span>
      </span>
    );
  }
  return (
    <span className="font-display font-bold text-[#8e98b5] tabular-nums">
      #{rank}
    </span>
  );
}

export function LeaderboardTable({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <>
      {/* Desktop & Tablet Table */}
      <div className="hidden md:block overflow-hidden rounded-lg border border-[#242a3d] bg-[#0e1017]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#242a3d] bg-[#141722] text-xs font-semibold uppercase tracking-wider text-[#9ba6c2]">
              <th scope="col" className="w-20 px-4 py-3.5">
                Rank
              </th>
              <th scope="col" className="px-4 py-3.5">
                Player
              </th>
              <th scope="col" className="px-4 py-3.5">
                Achievement
              </th>
              <th scope="col" className="px-4 py-3.5">
                Contribution Breakdown
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                Score
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#22273a]">
            {entries.map((entry) => {
              const member = getMemberByUsername(entry.username);
              const b = entry.breakdown;

              return (
                <tr
                  key={entry.username}
                  className="transition-colors hover:bg-[#141722]"
                >
                  <td className="px-4 py-4 align-middle">
                    <RankMarker rank={entry.rank} />
                  </td>

                  <td className="px-4 py-4 align-middle">
                    <Link
                      href={`/members/${entry.username}`}
                      className="inline-flex items-center gap-3 group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a799ff] rounded-md"
                    >
                      <UserAvatar
                        username={entry.username}
                        displayName={member.displayName}
                        color={member.avatarColor}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-[#f1f3f9] group-hover:text-[#a799ff] transition-colors">
                          {member.displayName}
                        </p>
                        <p className="font-mono text-xs text-[#8e98b5]">
                          {entry.minecraftIgn}
                        </p>
                      </div>
                    </Link>
                  </td>

                  <td className="px-4 py-4 align-middle">
                    <Badge tone={entry.rank === 1 ? "amber" : "slate"}>
                      {entry.badge}
                    </Badge>
                  </td>

                  <td className="px-4 py-4 align-middle">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#adb6cf] tabular-nums">
                      <span>
                        <strong className="font-semibold text-[#f1f3f9]">
                          {b.discussions}
                        </strong>{" "}
                        threads
                      </span>
                      <span>
                        <strong className="font-semibold text-[#f1f3f9]">
                          {b.helpfulAnswers}
                        </strong>{" "}
                        answers
                      </span>
                      <span>
                        <strong className="font-semibold text-[#f1f3f9]">
                          {b.schematicsUploaded}
                        </strong>{" "}
                        schematics
                      </span>
                      <span className="hidden lg:inline">
                        <strong className="font-semibold text-[#f1f3f9]">
                          {formatCompactNumber(b.schematicDownloads)}
                        </strong>{" "}
                        downloads
                      </span>
                      <span className="hidden xl:inline">
                        <strong className="font-semibold text-[#f1f3f9]">
                          {b.showcaseLikes}
                        </strong>{" "}
                        showcase likes
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-4 text-right align-middle tabular-nums whitespace-nowrap">
                    <span className="font-display text-base font-bold text-[#f1f3f9]">
                      {formatNumber(entry.score)}
                    </span>
                    <span className="ml-1.5 text-xs text-[#8e98b5]">
                      {entry.scoreLabel}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Compact Player Cards */}
      <div className="space-y-3 md:hidden">
        {entries.map((entry) => {
          const member = getMemberByUsername(entry.username);
          const b = entry.breakdown;

          return (
            <article
              key={entry.username}
              className="rounded-lg border border-[#242a3d] bg-[#0e1017] p-4 space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <RankMarker rank={entry.rank} />
                <Badge tone={entry.rank === 1 ? "amber" : "slate"}>
                  {entry.badge}
                </Badge>
              </div>

              <div className="flex items-center justify-between gap-3">
                <Link
                  href={`/members/${entry.username}`}
                  className="inline-flex items-center gap-3 min-w-0 group"
                >
                  <UserAvatar
                    username={entry.username}
                    displayName={member.displayName}
                    color={member.avatarColor}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#f1f3f9] group-hover:text-[#a799ff]">
                      {member.displayName}
                    </p>
                    <p className="truncate font-mono text-xs text-[#8e98b5]">
                      {entry.minecraftIgn}
                    </p>
                  </div>
                </Link>

                <div className="text-right shrink-0 tabular-nums">
                  <p className="font-display text-lg font-bold text-[#f1f3f9]">
                    {formatNumber(entry.score)}
                  </p>
                  <p className="text-[11px] text-[#8e98b5]">{entry.scoreLabel}</p>
                </div>
              </div>

              <dl className="grid grid-cols-3 gap-2 rounded-md border border-[#22273a] bg-[#141722] p-2.5 text-center text-xs tabular-nums">
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-[#8e98b5]">
                    Threads
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#f1f3f9]">
                    {b.discussions}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-[#8e98b5]">
                    Answers
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#f1f3f9]">
                    {b.helpfulAnswers}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-[#8e98b5]">
                    Schematics
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#f1f3f9]">
                    {b.schematicsUploaded}
                  </dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>
    </>
  );
}
