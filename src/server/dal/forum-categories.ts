import "server-only";
import { unstable_cache } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createPublicAnonClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { translateForumDbError } from "@/server/dal/forum-errors";
import type { Database } from "@/types/database";
import type { ForumCategoryItem } from "@/features/forum/types/forum";

type CategoryRow = Database["public"]["Tables"]["forum_categories"]["Row"];

export function mapCategoryRow(row: CategoryRow): ForumCategoryItem {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    icon: row.icon,
    displayOrder: row.display_order,
    isActive: row.is_active,
  };
}

async function fetchActiveCategoriesPublic(): Promise<ForumCategoryItem[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = createPublicAnonClient();
  const { data, error, status } = await supabase
    .from("forum_categories")
    .select(
      "id, name, slug, description, icon, display_order, is_active, created_at, updated_at"
    )
    .eq("is_active", true)
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    translateForumDbError(error, "listCategories", status);
  }

  return (data ?? []).map(mapCategoryRow);
}

const getCachedActiveForumCategories = unstable_cache(
  fetchActiveCategoriesPublic,
  ["forum-active-categories-v1"],
  {
    revalidate: 300,
    tags: ["forum-categories"],
  }
);

export async function listCategories(options?: {
  includeInactive?: boolean;
}): Promise<ForumCategoryItem[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  if (!options?.includeInactive) {
    try {
      return await getCachedActiveForumCategories();
    } catch (err) {
      // Fallback for non-Next.js test runners where incrementalCache is absent
      if (
        err instanceof Error &&
        err.message.includes("incrementalCache missing")
      ) {
        return fetchActiveCategoriesPublic();
      }
      throw err;
    }
  }

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("forum_categories")
    .select(
      "id, name, slug, description, icon, display_order, is_active, created_at, updated_at"
    )
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    translateForumDbError(error, "listCategories", status);
  }

  return (data ?? []).map(mapCategoryRow);
}

export async function getCategoryBySlug(
  slug: string
): Promise<ForumCategoryItem | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const normalized = slug.trim().toLowerCase();
  const active = await listCategories({ includeInactive: false });
  const hit = active.find((c) => c.slug === normalized);
  if (hit) {
    return hit;
  }

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("forum_categories")
    .select(
      "id, name, slug, description, icon, display_order, is_active, created_at, updated_at"
    )
    .eq("slug", normalized)
    .maybeSingle();

  if (error) {
    translateForumDbError(error, "getCategoryBySlug", status);
  }

  return data ? mapCategoryRow(data) : null;
}

export async function manageCategoryRpc(input: {
  categoryId: string;
  name: string;
  description?: string | null;
  isActive: boolean;
}): Promise<ForumCategoryItem> {
  const supabase = await createClient();
  const { data, error, status } = await supabase.rpc("manage_forum_category", {
    p_category_id: input.categoryId,
    p_name: input.name,
    p_description: input.description ?? null,
    p_is_active: input.isActive,
  });

  if (error || !data) {
    translateForumDbError(
      error ?? { message: "Category update failed." },
      "manageCategoryRpc",
      status
    );
  }

  return mapCategoryRow(data);
}
