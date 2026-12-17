import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { translateSchematicDbError } from "@/server/dal/schematic-errors";
import {
  mapSchematicCategoryRow,
  mapSchematicSummary,
  type JoinedSchematicRow,
} from "@/server/dal/schematics";
import type { Database } from "@/types/database";
import type {
  SchematicCategoryItem,
  SchematicFileFormat,
  SchematicModerationAction,
  SchematicModerationLogItem,
  SchematicReportStatus,
  SchematicSummary,
  SchematicVersionItem,
  SchematicVersionStatus,
} from "@/features/schematics/types/schematic";

export async function recordSchematicDownloadRpc(params: {
  schematicId: string;
  versionId?: string | null;
}): Promise<number> {
  const supabase = await createClient();
  const { data, error, status } = await supabase.rpc(
    "record_schematic_download",
    {
      p_schematic_id: params.schematicId,
      p_version_id: params.versionId ?? null,
    }
  );

  if (error) {
    translateSchematicDbError(error, "record_schematic_download", status);
  }

  return Number(data ?? 0);
}

export async function listSchematicsForModerationDal(
  viewerUserId: string
): Promise<SchematicSummary[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("schematics")
    .select(
      "id, author_id, category_id, title, slug, description, minecraft_version, file_format, file_path, preview_path, file_size, width, height, length, block_count, status, rejection_reason, is_featured, download_count, favorite_count, created_at, updated_at, submitted_at, published_at, deleted_at, category:schematic_categories!schematics_category_id_fkey(id, name, slug, description, icon, display_order, is_active, created_at, updated_at), author:profiles!schematics_author_id_fkey(id, username, display_name, minecraft_ign, avatar_path, is_public)"
    )
    .in("status", ["pending_review", "approved", "hidden", "rejected"])
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(80);

  if (error) {
    translateSchematicDbError(error, "list_schematics_for_moderation", status);
  }

  const rows = (data ?? []) as unknown as JoinedSchematicRow[];
  return Promise.all(
    rows.map((r) =>
      mapSchematicSummary(r, {
        viewerUserId,
        isStaff: true,
        favoritedSet: new Set(),
      })
    )
  );
}

export async function listPendingVersionsForStaffDal(): Promise<
  Array<
    SchematicVersionItem & {
      schematicTitle: string;
      schematicSlug: string;
    }
  >
> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("schematic_versions")
    .select(
      "id, schematic_id, version_label, file_format, file_size, changelog, status, rejection_reason, created_at, schematic:schematics(title, slug)"
    )
    .eq("status", "pending_review")
    .order("created_at", { ascending: true })
    .limit(50);

  if (error) {
    translateSchematicDbError(error, "list_pending_versions_for_staff", status);
  }

  return (data ?? []).map((v) => {
    const sch = v.schematic as unknown as {
      title?: string;
      slug?: string;
    } | null;

    return {
      id: v.id,
      schematicId: v.schematic_id,
      schematicTitle: sch?.title ?? "Schematic",
      schematicSlug: sch?.slug ?? "",
      versionLabel: v.version_label,
      fileFormat: v.file_format as SchematicFileFormat,
      fileSize: v.file_size,
      changelog: v.changelog,
      status: v.status as SchematicVersionStatus,
      rejectionReason: v.rejection_reason,
      createdAt: v.created_at,
    };
  });
}

export async function moderateSchematicRpc(params: {
  schematicId: string;
  action: SchematicModerationAction;
  reason?: string | null;
}): Promise<Database["public"]["Tables"]["schematics"]["Row"]> {
  const supabase = await createClient();
  const { data, error, status } = await supabase.rpc("moderate_schematic", {
    p_schematic_id: params.schematicId,
    p_action: params.action,
    p_reason: params.reason ?? null,
  });

  if (error || !data) {
    translateSchematicDbError(
      error ?? { message: "Moderation failed" },
      "moderate_schematic",
      status
    );
  }

  return data;
}

export async function moderateSchematicVersionRpc(params: {
  versionId: string;
  action: "approve" | "reject";
  reason?: string | null;
}): Promise<Database["public"]["Tables"]["schematic_versions"]["Row"]> {
  const supabase = await createClient();
  const { data, error, status } = await supabase.rpc(
    "moderate_schematic_version",
    {
      p_version_id: params.versionId,
      p_action: params.action,
      p_reason: params.reason ?? null,
    }
  );

  if (error || !data) {
    translateSchematicDbError(
      error ?? { message: "Version moderation failed" },
      "moderate_schematic_version",
      status
    );
  }

  return data;
}

export async function reviewSchematicReportRpc(params: {
  reportId: string;
  status: Exclude<SchematicReportStatus, "pending">;
  reason?: string | null;
}): Promise<Database["public"]["Tables"]["schematic_reports"]["Row"]> {
  const supabase = await createClient();
  const { data, error, status } = await supabase.rpc("review_schematic_report", {
    p_report_id: params.reportId,
    p_status: params.status,
    p_reason: params.reason ?? null,
  });

  if (error || !data) {
    translateSchematicDbError(
      error ?? { message: "Review report failed" },
      "review_schematic_report",
      status
    );
  }

  return data;
}

export async function manageSchematicCategoryRpc(params: {
  categoryId: string;
  name: string;
  description?: string | null;
  isActive: boolean;
}): Promise<SchematicCategoryItem> {
  const supabase = await createClient();
  const { data, error, status } = await supabase.rpc(
    "manage_schematic_category",
    {
      p_category_id: params.categoryId,
      p_name: params.name,
      p_description: params.description ?? null,
      p_is_active: params.isActive,
    }
  );

  if (error || !data) {
    translateSchematicDbError(
      error ?? { message: "Manage category failed" },
      "manage_schematic_category",
      status
    );
  }

  return mapSchematicCategoryRow(data);
}

export async function listSchematicModerationLogsDal(): Promise<
  SchematicModerationLogItem[]
> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("schematic_moderation_logs")
    .select(
      "id, schematic_id, moderator_id, action, reason, created_at, schematic:schematics(title, slug), moderator:profiles!schematic_moderation_logs_moderator_id_fkey(username)"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    translateSchematicDbError(error, "list_schematic_moderation_logs", status);
  }

  return (data ?? []).map((row) => {
    const sch = row.schematic as unknown as {
      title?: string;
      slug?: string;
    } | null;
    const mod = row.moderator as unknown as { username?: string } | null;

    return {
      id: row.id,
      schematicId: row.schematic_id,
      schematicTitle: sch?.title ?? "Schematic",
      schematicSlug: sch?.slug ?? "",
      moderatorId: row.moderator_id,
      moderatorUsername: mod?.username ?? "staff",
      action: row.action,
      reason: row.reason,
      createdAt: row.created_at,
    };
  });
}
