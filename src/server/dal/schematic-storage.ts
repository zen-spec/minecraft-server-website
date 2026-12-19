import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, hasSupabaseSecretKey } from "@/lib/supabase/admin";
import {
  isValidUserPreviewPath,
  isValidUserSchematicPath,
} from "@/features/schematics/schemas/schematic-schemas";
import type { SchematicStatus } from "@/features/schematics/types/schematic";

export const PREVIEW_SIGNED_URL_TTL_SECONDS = 300;
export const DOWNLOAD_SIGNED_URL_TTL_SECONDS = 120;

export interface PreviewUrlSignerDeps {
  isConfigured: () => boolean;
  hasSecretKey: () => boolean;
  signWithAdmin: (path: string, ttlSeconds: number) => Promise<string | null>;
  signWithSession: (path: string, ttlSeconds: number) => Promise<string | null>;
}

export function createPreviewSignedUrlResolver(deps: PreviewUrlSignerDeps) {
  return async function resolveAuthorizedPreviewUrl(params: {
    authorId: string;
    previewPath: string | null;
    status: SchematicStatus | string;
    deletedAt: string | null;
    viewerUserId: string | null;
    isStaff: boolean;
  }): Promise<string | null> {
    if (
      !deps.isConfigured() ||
      !isValidUserPreviewPath(params.authorId, params.previewPath)
    ) {
      return null;
    }

    const isOwner = Boolean(
      params.viewerUserId && params.viewerUserId === params.authorId
    );
    const isApprovedPublic =
      params.deletedAt === null && params.status === "approved";

    if (!isApprovedPublic && !isOwner && !params.isStaff) {
      return null;
    }

    try {
      if (deps.hasSecretKey()) {
        return await deps.signWithAdmin(
          params.previewPath,
          PREVIEW_SIGNED_URL_TTL_SECONDS
        );
      }

      if (isOwner || params.isStaff) {
        return await deps.signWithSession(
          params.previewPath,
          PREVIEW_SIGNED_URL_TTL_SECONDS
        );
      }

      return null;
    } catch {
      return null;
    }
  };
}

const resolveAuthorizedPreviewUrlCached = cache(
  async (
    authorId: string,
    previewPath: string | null,
    status: string,
    deletedAt: string | null,
    viewerUserId: string | null,
    isStaff: boolean
  ) =>
    resolveAuthorizedPreviewUrlImpl({
      authorId,
      previewPath,
      status,
      deletedAt,
      viewerUserId,
      isStaff,
    })
);

const resolveAuthorizedPreviewUrlImpl = createPreviewSignedUrlResolver({
  isConfigured: isSupabaseConfigured,
  hasSecretKey: hasSupabaseSecretKey,
  signWithAdmin: async (path, ttl) => {
    const admin = createAdminClient();
    const { data, error } = await admin.storage
      .from("schematic_previews")
      .createSignedUrl(path, ttl);
    return error || !data?.signedUrl ? null : data.signedUrl;
  },
  signWithSession: async (path, ttl) => {
    const supabase = await createClient();
    const { data, error } = await supabase.storage
      .from("schematic_previews")
      .createSignedUrl(path, ttl);
    return error || !data?.signedUrl ? null : data.signedUrl;
  },
});

export async function resolveAuthorizedPreviewUrl(params: {
  authorId: string;
  previewPath: string | null;
  status: SchematicStatus | string;
  deletedAt: string | null;
  viewerUserId: string | null;
  isStaff: boolean;
}): Promise<string | null> {
  return resolveAuthorizedPreviewUrlCached(
    params.authorId,
    params.previewPath,
    String(params.status),
    params.deletedAt,
    params.viewerUserId,
    params.isStaff
  );
}

export async function verifyUploadedStorageObject(params: {
  bucket: "schematics" | "schematic_previews";
  objectPath: string;
  maxBytes: number;
  allowedMimeTypes: readonly string[];
}): Promise<{
  exists: boolean;
  size: number;
  mimeType: string | null;
}> {
  if (!isSupabaseConfigured()) {
    return { exists: false, size: 0, mimeType: null };
  }

  const cleanPath = params.objectPath.trim();
  const lastSlash = cleanPath.lastIndexOf("/");
  if (lastSlash <= 0 || cleanPath.includes("..")) {
    return { exists: false, size: 0, mimeType: null };
  }

  const folder = cleanPath.slice(0, lastSlash);
  const filename = cleanPath.slice(lastSlash + 1);

  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(params.bucket)
    .list(folder, { search: filename, limit: 20 });

  if (error || !data) {
    return { exists: false, size: 0, mimeType: null };
  }

  const match = data.find((entry) => entry.name === filename);
  if (!match) {
    return { exists: false, size: 0, mimeType: null };
  }

  const meta = (match.metadata ?? {}) as Record<string, unknown>;
  const rawSize = typeof meta.size === "number" ? meta.size : Number(meta.size ?? 0);
  const mimeType =
    typeof meta.mimetype === "string" ? meta.mimetype.toLowerCase() : null;

  if (!Number.isFinite(rawSize) || rawSize <= 0 || rawSize > params.maxBytes) {
    return { exists: false, size: rawSize || 0, mimeType };
  }

  if (
    mimeType &&
    !params.allowedMimeTypes.some((allowed) => allowed.toLowerCase() === mimeType)
  ) {
    return { exists: false, size: rawSize, mimeType };
  }

  return {
    exists: true,
    size: rawSize,
    mimeType,
  };
}

export async function createSignedSchematicDownloadUrl(params: {
  authorId: string;
  filePath: string;
  status: string;
  deletedAt: string | null;
  viewerUserId: string;
  isStaff: boolean;
  downloadFilename: string;
}): Promise<string | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  if (
    params.deletedAt !== null ||
    params.status !== "approved" ||
    !isValidUserSchematicPath(params.authorId, params.filePath)
  ) {
    return null;
  }

  const safeFilename = params.downloadFilename.replace(/[^a-zA-Z0-9._-]/g, "-");

  if (hasSupabaseSecretKey()) {
    const admin = createAdminClient();
    const { data, error } = await admin.storage
      .from("schematics")
      .createSignedUrl(params.filePath, DOWNLOAD_SIGNED_URL_TTL_SECONDS, {
        download: safeFilename,
      });
    return error || !data?.signedUrl ? null : data.signedUrl;
  }

  // Fallback for local environments without SUPABASE_SECRET_KEY when viewer is owner or staff
  if (params.viewerUserId === params.authorId || params.isStaff) {
    const supabase = await createClient();
    const { data, error } = await supabase.storage
      .from("schematics")
      .createSignedUrl(params.filePath, DOWNLOAD_SIGNED_URL_TTL_SECONDS, {
        download: safeFilename,
      });
    return error || !data?.signedUrl ? null : data.signedUrl;
  }

  return null;
}

export async function createStaffInspectionUrl(params: {
  authorId: string;
  filePath: string;
  downloadFilename: string;
}): Promise<string | null> {
  if (
    !isSupabaseConfigured() ||
    !isValidUserSchematicPath(params.authorId, params.filePath)
  ) {
    return null;
  }

  const safeFilename = params.downloadFilename.replace(/[^a-zA-Z0-9._-]/g, "-");

  if (hasSupabaseSecretKey()) {
    const admin = createAdminClient();
    const { data, error } = await admin.storage
      .from("schematics")
      .createSignedUrl(params.filePath, DOWNLOAD_SIGNED_URL_TTL_SECONDS, {
        download: safeFilename,
      });
    return error || !data?.signedUrl ? null : data.signedUrl;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from("schematics")
    .createSignedUrl(params.filePath, DOWNLOAD_SIGNED_URL_TTL_SECONDS, {
      download: safeFilename,
    });
  return error || !data?.signedUrl ? null : data.signedUrl;
}
