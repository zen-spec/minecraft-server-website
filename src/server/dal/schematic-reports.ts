import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { translateSchematicDbError } from "@/server/dal/schematic-errors";
import type {
  SchematicReportItem,
  SchematicReportStatus,
} from "@/features/schematics/types/schematic";

export async function insertSchematicReportDal(input: {
  schematicId: string;
  reporterId: string;
  reason: string;
  description: string | null;
}): Promise<{ id: string }> {
  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("schematic_reports")
    .insert({
      schematic_id: input.schematicId,
      reporter_id: input.reporterId,
      reason: input.reason,
      description: input.description,
    })
    .select("id")
    .single();

  if (error || !data) {
    translateSchematicDbError(
      error ?? { message: "Report failed" },
      "insert_schematic_report",
      status
    );
  }

  return data;
}

export async function listSchematicReportsForStaffDal(options?: {
  statusFilter?: SchematicReportStatus | "all";
}): Promise<SchematicReportItem[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createClient();
  let query = supabase
    .from("schematic_reports")
    .select(
      "id, schematic_id, reporter_id, reason, description, status, reviewed_by, reviewed_at, created_at, schematic:schematics(title, slug, status), reporter:profiles!schematic_reports_reporter_id_fkey(username)"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (options?.statusFilter && options.statusFilter !== "all") {
    query = query.eq("status", options.statusFilter);
  }

  const { data, error, status } = await query;
  if (error) {
    translateSchematicDbError(error, "list_schematic_reports", status);
  }

  return (data ?? []).map((row) => {
    const sch = row.schematic as unknown as {
      title?: string;
      slug?: string;
      status?: string;
    } | null;
    const rep = row.reporter as unknown as { username?: string } | null;

    return {
      id: row.id,
      schematicId: row.schematic_id,
      schematicTitle: sch?.title ?? "Unknown schematic",
      schematicSlug: sch?.slug ?? "",
      schematicStatus: sch?.status ?? "unknown",
      reporterId: row.reporter_id,
      reporterUsername: rep?.username ?? "member",
      reason: row.reason,
      description: row.description,
      status: row.status as SchematicReportStatus,
      reviewedBy: row.reviewed_by,
      reviewedAt: row.reviewed_at,
      createdAt: row.created_at,
    };
  });
}
