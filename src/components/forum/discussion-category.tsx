import { Badge } from "@/components/ui/badge";
import { forumCategories } from "@/data/categories";
import type { ForumCategorySlug } from "@/types";

export function DiscussionCategory({ slug }: { slug: ForumCategorySlug }) {
  const category = forumCategories.find((c) => c.slug === slug);
  return (
    <Badge tone={category?.accentTone ?? "slate"}>
      {category?.name ?? slug}
    </Badge>
  );
}
