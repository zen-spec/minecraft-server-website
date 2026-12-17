"use client";

import Link from "next/link";
import type {
  DiscussionThread,
  MemberActivityItem,
  SchematicItem,
  ShowcaseItem,
} from "@/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DiscussionCard } from "@/components/forum/discussion-card";
import { SchematicGrid } from "@/components/schematics/schematic-grid";
import { ShowcaseCard } from "@/components/showcase/showcase-card";
import { EmptyState } from "@/components/shared/empty-state";

interface MemberProfileTabsProps {
  discussions: DiscussionThread[];
  schematics: SchematicItem[];
  showcases: ShowcaseItem[];
  activity: MemberActivityItem[];
}

export function MemberProfileTabs({
  discussions,
  schematics,
  showcases,
  activity,
}: MemberProfileTabsProps) {
  return (
    <Tabs defaultValue="schematics">
      <TabsList aria-label="Member contributions">
        <TabsTrigger value="schematics">
          Schematics ({schematics.length})
        </TabsTrigger>
        <TabsTrigger value="discussions">
          Discussions ({discussions.length})
        </TabsTrigger>
        <TabsTrigger value="showcases">
          Showcases ({showcases.length})
        </TabsTrigger>
        <TabsTrigger value="activity">
          Activity History ({activity.length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="schematics">
        {schematics.length === 0 ? (
          <EmptyState
            title="No published schematics yet"
            description="This member has not uploaded any sample schematics yet."
          />
        ) : (
          <SchematicGrid schematics={schematics} />
        )}
      </TabsContent>

      <TabsContent value="discussions">
        {discussions.length === 0 ? (
          <EmptyState
            title="No discussions started yet"
            description="This member has not started any sample forum threads yet."
          />
        ) : (
          <div className="space-y-4">
            {discussions.map((d) => (
              <DiscussionCard key={d.id} thread={d} />
            ))}
          </div>
        )}
      </TabsContent>

      <TabsContent value="showcases">
        {showcases.length === 0 ? (
          <EmptyState
            title="No showcase builds posted yet"
            description="This member has not shared any sample showcase builds yet."
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {showcases.map((s) => (
              <ShowcaseCard key={s.id} item={s} />
            ))}
          </div>
        )}
      </TabsContent>

      <TabsContent value="activity">
        {activity.length === 0 ? (
          <EmptyState
            title="No recent activity recorded"
            description="Sample activity entries will appear here once recorded."
          />
        ) : (
          <ul className="divide-y divide-[#242a3f] rounded-xl border border-[#242a3f] bg-[#11131c]">
            {activity.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <Link
                  href={item.href}
                  className="text-sm font-medium text-[#f1f3f9] hover:text-[#a594ff]"
                >
                  {item.title}
                </Link>
                <span className="text-xs text-[#8e98b5]">{item.timestamp}</span>
              </li>
            ))}
          </ul>
        )}
      </TabsContent>
    </Tabs>
  );
}
