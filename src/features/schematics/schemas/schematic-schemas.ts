import { z } from "zod";

export const SCHEMATIC_ALLOWED_EXTENSIONS = [
  ".schem",
  ".schematic",
  ".litematic",
] as const;

export const SCHEMATIC_ALLOWED_MIME_TYPES = [
  "application/octet-stream",
  "application/gzip",
  "application/x-gzip",
] as const;

export const PREVIEW_ALLOWED_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export const SCHEMATIC_MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB (matches bucket limit)
export const PREVIEW_MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB (matches schematic_previews bucket limit)
export const MAX_SCHEMATIC_TITLE_LENGTH = 120;
export const MAX_SCHEMATIC_DESCRIPTION_LENGTH = 8000;

export const SCHEMATIC_MINECRAFT_VERSIONS = [
  "1.21.4",
  "1.21.1",
  "1.21",
  "1.20.4",
  "1.20.1",
  "1.19.4",
] as const;

export const schematicFileFormatSchema = z.enum(SCHEMATIC_ALLOWED_EXTENSIONS);

export const previewImageMimeSchema = z.enum(PREVIEW_ALLOWED_MIME_TYPES);

export function previewExtensionFromMime(
  mime: z.infer<typeof previewImageMimeSchema>
): "png" | "jpg" | "webp" {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
}

export function isValidSchematicFilename(filename: string): {
  valid: boolean;
  extension: (typeof SCHEMATIC_ALLOWED_EXTENSIONS)[number] | null;
} {
  const clean = filename.trim().toLowerCase();
  if (!clean || clean.includes("..") || clean.includes("/") || clean.includes("\\")) {
    return { valid: false, extension: null };
  }
  for (const ext of SCHEMATIC_ALLOWED_EXTENSIONS) {
    if (clean.endsWith(ext) && clean.length > ext.length) {
      return { valid: true, extension: ext };
    }
  }
  return { valid: false, extension: null };
}

export function isValidUserSchematicPath(
  ownerUserId: string,
  filePath: string
): boolean {
  if (!filePath || filePath.includes("..")) return false;
  const match =
    /^([0-9a-fA-F-]{36})\/([0-9a-fA-F-]{36})\/([0-9a-fA-F-]{36})\.(schem|schematic|litematic)$/.exec(
      filePath.trim()
    );
  return Boolean(match && match[1].toLowerCase() === ownerUserId.toLowerCase());
}

export function isValidUserPreviewPath(
  ownerUserId: string,
  previewPath: string | null
): previewPath is string {
  if (!previewPath || previewPath.includes("..")) return false;
  const match =
    /^([0-9a-fA-F-]{36})\/([0-9a-fA-F-]{36})\/([0-9a-fA-F-]{36})\.(png|jpg|jpeg|webp)$/.exec(
      previewPath.trim()
    );
  return Boolean(match && match[1].toLowerCase() === ownerUserId.toLowerCase());
}

const optionalDimension = (maxVal: number) =>
  z.preprocess(
    (v) => (v === "" || v === undefined || v === null ? null : Number(v)),
    z.number().int().min(1).max(maxVal).nullable().optional()
  );

const optionalBlockCount = z.preprocess(
  (v) => (v === "" || v === undefined || v === null ? null : Number(v)),
  z.number().int().min(1).max(100_000_000).nullable().optional()
);

export const reserveSchematicUploadSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(5, "Title must be at least 5 characters.")
      .max(MAX_SCHEMATIC_TITLE_LENGTH, `Title cannot exceed ${MAX_SCHEMATIC_TITLE_LENGTH} characters.`),
    categoryId: z.string().uuid("Select a valid category."),
    minecraftVersion: z.string().trim().min(3, "Select a Minecraft version.").max(24),
    description: z
      .string()
      .trim()
      .min(20, "Description must be at least 20 characters.")
      .max(MAX_SCHEMATIC_DESCRIPTION_LENGTH, `Description cannot exceed ${MAX_SCHEMATIC_DESCRIPTION_LENGTH} characters.`),
    fileName: z.string().trim().min(5).max(180),
    fileFormat: schematicFileFormatSchema,
    fileSize: z
      .number()
      .int()
      .min(1, "Selected schematic file cannot be empty.")
      .max(SCHEMATIC_MAX_FILE_BYTES, "Schematic exceeds the 10 MB size limit."),
    width: optionalDimension(1024),
    height: optionalDimension(512),
    length: optionalDimension(1024),
    blockCount: optionalBlockCount,
    previewMimeType: previewImageMimeSchema.nullable().optional(),
    previewSize: z
      .number()
      .int()
      .min(1)
      .max(PREVIEW_MAX_FILE_BYTES, "Preview image exceeds the 5 MB limit.")
      .nullable()
      .optional(),
    saveAsDraft: z.boolean().optional().default(false),
  })
  .strict();

export const finalizeSchematicUploadSchema = z
  .object({
    schematicId: z.string().uuid("Invalid schematic identifier."),
  })
  .strict();

export const updateSchematicMetadataSchema = z
  .object({
    schematicId: z.string().uuid("Invalid schematic identifier."),
    title: z
      .string()
      .trim()
      .min(5, "Title must be at least 5 characters.")
      .max(MAX_SCHEMATIC_TITLE_LENGTH),
    categoryId: z.string().uuid("Select a valid category."),
    minecraftVersion: z.string().trim().min(3).max(24),
    description: z
      .string()
      .trim()
      .min(20, "Description must be at least 20 characters.")
      .max(MAX_SCHEMATIC_DESCRIPTION_LENGTH),
    width: optionalDimension(1024),
    height: optionalDimension(512),
    length: optionalDimension(1024),
    blockCount: optionalBlockCount,
    targetStatus: z.enum(["draft", "pending_review"]).nullable().optional(),
  })
  .strict();

export const reserveSchematicVersionSchema = z
  .object({
    schematicId: z.string().uuid("Invalid schematic identifier."),
    versionLabel: z
      .string()
      .trim()
      .min(1, "Version label is required.")
      .max(32, "Version label cannot exceed 32 characters."),
    changelog: z.string().trim().max(2000).nullable().optional(),
    fileName: z.string().trim().min(5).max(180),
    fileFormat: schematicFileFormatSchema,
    fileSize: z
      .number()
      .int()
      .min(1)
      .max(SCHEMATIC_MAX_FILE_BYTES, "Schematic exceeds the 10 MB limit."),
  })
  .strict();

export const finalizeSchematicVersionSchema = z
  .object({
    versionId: z.string().uuid("Invalid version identifier."),
  })
  .strict();

export const reportSchematicSchema = z
  .object({
    schematicId: z.string().uuid("Invalid schematic identifier."),
    reason: z.string().trim().min(3, "Provide a clear report reason.").max(60),
    description: z.string().trim().max(1000).nullable().optional(),
  })
  .strict();

export const moderateSchematicSchema = z
  .object({
    schematicId: z.string().uuid("Invalid schematic identifier."),
    action: z.enum([
      "approve",
      "reject",
      "hide",
      "restore",
      "feature",
      "unfeature",
    ]),
    reason: z.string().trim().max(500).nullable().optional(),
  })
  .strict();

export const moderateVersionSchema = z
  .object({
    versionId: z.string().uuid("Invalid version identifier."),
    action: z.enum(["approve", "reject"]),
    reason: z.string().trim().max(500).nullable().optional(),
  })
  .strict();

export const reviewSchematicReportSchema = z
  .object({
    reportId: z.string().uuid("Invalid report identifier."),
    status: z.enum(["reviewed", "dismissed", "action_taken"]),
    reason: z.string().trim().max(500).nullable().optional(),
  })
  .strict();

export const manageSchematicCategorySchema = z
  .object({
    categoryId: z.string().uuid("Invalid category identifier."),
    name: z.string().trim().min(2).max(50),
    description: z.string().trim().max(300).nullable().optional(),
    isActive: z.boolean(),
  })
  .strict();

export const schematicListQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(""),
  categorySlug: z.string().trim().max(50).optional().default("all"),
  version: z.string().trim().max(24).optional().default("all"),
  fileFormat: z
    .enum(["all", ".schem", ".schematic", ".litematic"])
    .optional()
    .default("all"),
  sort: z
    .enum(["latest", "most-downloaded", "most-favorited", "featured"])
    .optional()
    .default("latest"),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
});
