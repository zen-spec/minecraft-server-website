import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/config";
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

export async function listCategories(options?: {
  includeInactive?: boolean;
}): Promise<ForumCategoryItem[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = await createClient();
  let query = supabase
    .from("forum_categories")
    .select("id, name, slug, description, icon, display_order, is_active, created_at, updated_at")
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });

  if (!options?.includeInactive) {
    query = query.eq("is_active", true);
  }

  const { data, error, status } = await query;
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

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("forum_categories")
    .select("id, name, slug, description, icon, display_order, is_active, created_at, updated_at")
    .eq("slug", slug.trim().toLowerCase())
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

  if (error) {
    translateForumDbError(error, "manageCategoryRpc", status);
  }

  return mapCategoryRow(data);
}
