import { Badge } from "@/components/ui/badge";
import type { ForumCategoryItem } from "@/features/forum/types/forum";

type BadgeTone = "violet" | "blue" | "emerald" | "amber" | "rose" | "slate";

const CATEGORY_TONES: Record<string, BadgeTone> = {
  "general-discussion": "slate",
  "questions-help": "blue",
  suggestions: "violet",
  "bug-reports": "rose",
  "redstone-farms": "amber",
  "builds-showcase": "emerald",
  "team-recruitment": "violet",
};

export function ForumCategoryBadge({
  category,
}: {
  category: Pick<ForumCategoryItem, "slug" | "name">;
}) {
  const tone = CATEGORY_TONES[category.slug] ?? "slate";
  return <Badge tone={tone}>{category.name}</Badge>;
}
