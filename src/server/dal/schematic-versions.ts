import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { translateSchematicDbError } from "@/server/dal/schematic-errors";
import type { Database } from "@/types/database";
import type { SchematicFileFormat } from "@/features/schematics/types/schematic";

export async function getSchematicVersionByIdDal(versionId: string): Promise<{
  id: string;
  schematicId: string;
  filePath: string;
  fileFormat: string;
  uploadedBy: string;
  status: string;
} | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("schematic_versions")
    .select("id, schematic_id, file_path, file_format, uploaded_by, status")
    .eq("id", versionId)
    .maybeSingle();

  if (error) {
    translateSchematicDbError(error, "get_schematic_version", status);
  }
  if (!data) return null;

  return {
    id: data.id,
    schematicId: data.schematic_id,
    filePath: data.file_path,
    fileFormat: data.file_format,
    uploadedBy: data.uploaded_by,
    status: data.status,
  };
}

export async function insertVersionReservationDal(input: {
  id: string;
  schematicId: string;
  versionLabel: string;
  filePath: string;
  fileFormat: SchematicFileFormat;
  changelog: string | null;
  uploadedBy: string;
}): Promise<{ id: string }> {
  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("schematic_versions")
    .insert({
      id: input.id,
      schematic_id: input.schematicId,
      version_label: input.versionLabel,
      file_path: input.filePath,
      file_format: input.fileFormat,
      file_size: 0,
      changelog: input.changelog,
      uploaded_by: input.uploadedBy,
      status: "pending_upload",
    })
    .select("id")
    .single();

  if (error || !data) {
    translateSchematicDbError(
      error ?? { message: "Version insert failed" },
      "insert_version_reservation",
      status
    );
  }

  return data;
}

export async function finalizeSchematicVersionRpc(params: {
  versionId: string;
  verifiedSize: number;
}): Promise<Database["public"]["Tables"]["schematic_versions"]["Row"]> {
  const supabase = await createClient();
  const { data, error, status } = await supabase.rpc("finalize_schematic_version", {
    p_version_id: params.versionId,
    p_verified_size: params.verifiedSize,
  });

  if (error || !data) {
    translateSchematicDbError(
      error ?? { message: "Finalize version failed" },
      "finalize_schematic_version",
      status
    );
  }

  return data;
}
