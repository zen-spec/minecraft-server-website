"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { AuthorizationError } from "@/lib/security/authorization";
import { SchematicRepositoryError } from "@/server/dal/schematic-errors";
import {
  finalizeSchematicUploadSchema,
  finalizeSchematicVersionSchema,
  manageSchematicCategorySchema,
  moderateSchematicSchema,
  moderateVersionSchema,
  reportSchematicSchema,
  reserveSchematicUploadSchema,
  reserveSchematicVersionSchema,
  reviewSchematicReportSchema,
  updateSchematicMetadataSchema,
} from "@/features/schematics/schemas/schematic-schemas";
import {
  createSchematicDraft,
  deleteSchematic,
  finalizeSchematicUpload,
  finalizeSchematicVersion,
  inspectPendingSchematicFile,
  manageSchematicCategory,
  moderateSchematic,
  moderateSchematicVersion,
  reportSchematic,
  requestSchematicDownload,
  reserveSchematicUpload,
  reserveSchematicVersion,
  reviewSchematicReport,
  toggleSchematicFavorite,
  updateSchematicMetadata,
} from "@/features/schematics/services/schematic-service";
import type { ActionResult } from "@/types/auth";
import type {
  UploadReservationResult,
  VersionReservationResult,
} from "@/features/schematics/types/schematic";

function handleActionError(err: unknown): ActionResult<never> {
  if (err instanceof AuthorizationError) {
    return {
      ok: false,
      error: err.message,
      code: err.status === 401 ? "UNAUTHORIZED" : "FORBIDDEN",
    };
  }
  if (err instanceof SchematicRepositoryError) {
    return {
      ok: false,
      error: err.message,
      code: err.code,
    };
  }
  return {
    ok: false,
    error: "Unexpected schematic action error. Please try again.",
    code: "UNKNOWN",
  };
}

function toFieldErrors(
  issues: Array<{ path: (string | number)[]; message: string }>
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!map[key]) map[key] = issue.message;
  }
  return map;
}

export async function reserveSchematicUploadAction(
  rawInput: unknown
): Promise<ActionResult<UploadReservationResult>> {
  const parsed = reserveSchematicUploadSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check your schematic details.",
      fieldErrors: toFieldErrors(parsed.error.issues),
      code: "VALIDATION",
    };
  }

  try {
    const data = parsed.data.saveAsDraft
      ? await createSchematicDraft(parsed.data)
      : await reserveSchematicUpload(parsed.data);

    revalidatePath("/dashboard");
    return { ok: true, data };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function finalizeSchematicUploadAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; slug: string; status: string }>> {
  const parsed = finalizeSchematicUploadSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid schematic submission.",
      code: "VALIDATION",
    };
  }

  try {
    const updated = await finalizeSchematicUpload(parsed.data.schematicId);
    revalidatePath("/schematics");
    revalidatePath(`/schematics/${updated.slug}`);
    revalidatePath("/schematics/moderation");
    revalidatePath("/dashboard");
    return {
      ok: true,
      data: { id: updated.id, slug: updated.slug, status: updated.status },
    };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function updateSchematicMetadataAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; slug: string; status: string }>> {
  const parsed = updateSchematicMetadataSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid schematic details.",
      fieldErrors: toFieldErrors(parsed.error.issues),
      code: "VALIDATION",
    };
  }

  try {
    const updated = await updateSchematicMetadata(parsed.data);
    revalidatePath("/schematics");
    revalidatePath(`/schematics/${updated.slug}`);
    revalidatePath("/schematics/moderation");
    revalidatePath("/dashboard");
    return {
      ok: true,
      data: { id: updated.id, slug: updated.slug, status: updated.status },
    };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function reserveSchematicVersionAction(
  rawInput: unknown
): Promise<ActionResult<VersionReservationResult>> {
  const parsed = reserveSchematicVersionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid version details.",
      fieldErrors: toFieldErrors(parsed.error.issues),
      code: "VALIDATION",
    };
  }

  try {
    const data = await reserveSchematicVersion(parsed.data);
    return { ok: true, data };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function finalizeSchematicVersionAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; status: string }>> {
  const parsed = finalizeSchematicVersionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Invalid version identifier.",
      code: "VALIDATION",
    };
  }

  try {
    const ver = await finalizeSchematicVersion(parsed.data.versionId);
    revalidatePath("/schematics");
    revalidatePath("/schematics/moderation");
    return { ok: true, data: { id: ver.id, status: ver.status } };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteSchematicAction(
  schematicId: string
): Promise<ActionResult<{ deleted: boolean }>> {
  if (!schematicId) {
    return { ok: false, error: "Invalid schematic.", code: "VALIDATION" };
  }
  try {
    const deleted = await deleteSchematic(schematicId);
    revalidatePath("/schematics");
    revalidatePath("/dashboard");
    return { ok: true, data: { deleted } };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function toggleSchematicFavoriteAction(
  schematicId: string
): Promise<ActionResult<{ favorited: boolean }>> {
  if (!schematicId) {
    return { ok: false, error: "Invalid schematic.", code: "VALIDATION" };
  }
  try {
    const res = await toggleSchematicFavorite(schematicId);
    revalidatePath("/schematics");
    revalidatePath("/dashboard");
    return { ok: true, data: res };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function requestSchematicDownloadAction(
  schematicId: string
): Promise<
  ActionResult<{ signedUrl: string; downloadCount: number; filename: string }>
> {
  if (!schematicId) {
    return { ok: false, error: "Invalid schematic.", code: "VALIDATION" };
  }
  try {
    const res = await requestSchematicDownload(schematicId);
    revalidatePath("/schematics");
    return { ok: true, data: res };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function inspectPendingSchematicFileAction(
  schematicId: string
): Promise<ActionResult<{ signedUrl: string; filename: string }>> {
  if (!schematicId) {
    return { ok: false, error: "Invalid schematic.", code: "VALIDATION" };
  }
  try {
    const res = await inspectPendingSchematicFile(schematicId);
    return { ok: true, data: res };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function reportSchematicAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  const parsed = reportSchematicSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check report details.",
      fieldErrors: toFieldErrors(parsed.error.issues),
      code: "VALIDATION",
    };
  }

  try {
    const data = await reportSchematic(parsed.data);
    revalidatePath("/schematics/moderation");
    return { ok: true, data };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function moderateSchematicAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; status: string }>> {
  const parsed = moderateSchematicSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid moderation payload.",
      code: "VALIDATION",
    };
  }

  try {
    const row = await moderateSchematic(parsed.data);
    revalidatePath("/schematics");
    revalidatePath(`/schematics/${row.slug}`);
    revalidatePath("/schematics/moderation");
    revalidatePath("/dashboard");
    return { ok: true, data: { id: row.id, status: row.status } };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function moderateSchematicVersionAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; status: string }>> {
  const parsed = moderateVersionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid version moderation payload.",
      code: "VALIDATION",
    };
  }

  try {
    const ver = await moderateSchematicVersion(parsed.data);
    revalidatePath("/schematics");
    revalidatePath("/schematics/moderation");
    return { ok: true, data: { id: ver.id, status: ver.status } };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function reviewSchematicReportAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; status: string }>> {
  const parsed = reviewSchematicReportSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Invalid report review payload.",
      code: "VALIDATION",
    };
  }

  try {
    const row = await reviewSchematicReport(parsed.data);
    revalidatePath("/schematics/moderation");
    return { ok: true, data: { id: row.id, status: row.status } };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function manageSchematicCategoryAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  const parsed = manageSchematicCategorySchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid category details.",
      code: "VALIDATION",
    };
  }

  try {
    const cat = await manageSchematicCategory(parsed.data);
    revalidateTag("schematic-categories");
    revalidatePath("/schematics");
    revalidatePath("/schematics/upload");
    revalidatePath("/schematics/moderation");
    return { ok: true, data: { id: cat.id } };
  } catch (err) {
    return handleActionError(err);
  }
}
