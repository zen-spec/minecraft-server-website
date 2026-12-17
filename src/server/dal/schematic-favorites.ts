import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { translateSchematicDbError } from "@/server/dal/schematic-errors";
import {
  mapSchematicSummary,
  type JoinedSchematicRow,
} from "@/server/dal/schematics";
import type { SchematicSummary } from "@/features/schematics/types/schematic";

export async function toggleSchematicFavoriteDal(
  schematicId: string,
  userId: string
): Promise<{ favorited: boolean }> {
  const supabase = await createClient();

  const { data: existing, error: findErr, status: findStatus } = await supabase
    .from("schematic_favorites")
    .select("id")
    .eq("schematic_id", schematicId)
    .eq("user_id", userId)
    .maybeSingle();

  if (findErr) {
    translateSchematicDbError(findErr, "check_schematic_favorite", findStatus);
  }

  if (existing) {
    const { error: delErr, status: delStatus } = await supabase
      .from("schematic_favorites")
      .delete()
      .eq("id", existing.id);

    if (delErr) {
      translateSchematicDbError(delErr, "remove_schematic_favorite", delStatus);
    }
    return { favorited: false };
  }

  const { error: insErr, status: insStatus } = await supabase
    .from("schematic_favorites")
    .insert({ schematic_id: schematicId, user_id: userId });

  if (insErr) {
    translateSchematicDbError(insErr, "add_schematic_favorite", insStatus);
  }

  return { favorited: true };
}

export async function listMemberFavoritesDal(
  userId: string
): Promise<SchematicSummary[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createClient();
  const { data: favRows, error, status } = await supabase
    .from("schematic_favorites")
    .select(
      "schematic_id, schematic:schematics(id, author_id, category_id, title, slug, description, minecraft_version, file_format, file_path, preview_path, file_size, width, height, length, block_count, status, rejection_reason, is_featured, download_count, favorite_count, created_at, updated_at, submitted_at, published_at, deleted_at, category:schematic_categories!schematics_category_id_fkey(id, name, slug, description, icon, display_order, is_active, created_at, updated_at), author:profiles!schematics_author_id_fkey(id, username, display_name, minecraft_ign, avatar_path, is_public))"
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    translateSchematicDbError(error, "list_member_favorites", status);
  }

  const rows = (favRows ?? [])
    .map((entry) => entry.schematic as unknown as JoinedSchematicRow | null)
    .filter(
      (s): s is JoinedSchematicRow =>
        Boolean(s && s.status === "approved" && s.deleted_at === null)
    );

  const favSet = new Set(rows.map((r) => r.id));

  return Promise.all(
    rows.map((r) =>
      mapSchematicSummary(r, {
        viewerUserId: userId,
        isStaff: false,
        favoritedSet: favSet,
      })
    )
  );
}
