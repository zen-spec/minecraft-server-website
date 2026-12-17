import type { CommunityStatItem } from "@/types";
import { formatNumber } from "@/lib/utils";

export function CommunityStats({ stats }: { stats: CommunityStatItem[] }) {
  return (
    <section
      aria-labelledby="community-stats-heading"
      className="border-y border-[#242a3d] bg-[#0d0f16]"
    >
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="community-stats-heading"
            className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9ba6c2]"
          >
            Prototype Catalog Overview
          </h2>
          <span className="text-xs text-[#8e98b5]">
            Counts reflect the current sample dataset; live member metrics connect with backend
          </span>
        </div>

        <dl className="grid grid-cols-2 gap-6 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-[#242a3d]">
          {stats.map((item, idx) => (
            <div key={item.id} className={idx === 0 ? "lg:pr-6" : "lg:px-6"}>
              <dt className="text-sm font-medium text-[#9ba6c2]">{item.label}</dt>
              <dd className="mt-1 font-display text-3xl font-bold tracking-tight text-[#f1f3f9] tabular-nums">
                {formatNumber(item.value)}
              </dd>
              <p className="mt-1 text-xs text-[#8e98b5]">{item.detail}</p>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
