import "server-only";
import { randomUUID } from "node:crypto";
import {
  AuthorizationError,
  getCurrentUser,
  getStaffMembership,
  requireStaff,
  requireUser,
} from "@/lib/security/authorization";
import {
  checkRateLimit,
  getAnonymousClientIdentifier,
  RATE_LIMIT_FAILURE_POLICIES,
  type RateLimiter,
} from "@/lib/security/rate-limit";
import {
  isValidSchematicFilename,
  isValidUserPreviewPath,
  isValidUserSchematicPath,
  PREVIEW_ALLOWED_MIME_TYPES,
  PREVIEW_MAX_FILE_BYTES,
  previewExtensionFromMime,
  SCHEMATIC_ALLOWED_MIME_TYPES,
  SCHEMATIC_MAX_FILE_BYTES,
} from "@/features/schematics/schemas/schematic-schemas";
import { SchematicRepositoryError } from "@/server/dal/schematic-errors";
import {
  finalizeSchematicUploadRpc,
  getSchematicBySlugDal,
  getSchematicCategoryBySlugDal,
  getSchematicOwnershipDal,
  insertSchematicReservationDal,
  listMemberUploadsDal,
  listRelatedSchematicsDal,
  listSchematicCategoriesDal,
  listSchematicsDal,
  softDeleteSchematicRpc,
  updateOwnSchematicSubmissionRpc,
} from "@/server/dal/schematics";
import {
  finalizeSchematicVersionRpc,
  getSchematicVersionByIdDal,
  insertVersionReservationDal,
} from "@/server/dal/schematic-versions";
import {
  createSignedSchematicDownloadUrl,
  createStaffInspectionUrl,
  verifyUploadedStorageObject,
} from "@/server/dal/schematic-storage";
import {
  listMemberFavoritesDal,
  toggleSchematicFavoriteDal,
} from "@/server/dal/schematic-favorites";
import {
  insertSchematicReportDal,
  listSchematicReportsForStaffDal,
} from "@/server/dal/schematic-reports";
import {
  listPendingVersionsForStaffDal,
  listSchematicModerationLogsDal,
  listSchematicsForModerationDal,
  manageSchematicCategoryRpc,
  moderateSchematicRpc,
  moderateSchematicVersionRpc,
  recordSchematicDownloadRpc,
  reviewSchematicReportRpc,
} from "@/server/dal/schematic-moderation";
import type {
  AuthenticatedUser,
  StaffMembershipInfo,
  StaffRole,
} from "@/types/auth";
import type {
  PaginatedSchematicsResult,
  SchematicCategoryItem,
  SchematicDetail,
  SchematicFileFormat,
  SchematicModerationAction,
  SchematicModerationLogItem,
  SchematicReportItem,
  SchematicReportStatus,
  SchematicSortOption,
  SchematicSummary,
  UploadReservationResult,
  VersionReservationResult,
} from "@/features/schematics/types/schematic";

export function buildSchematicSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
  const suffix = randomUUID().slice(0, 6);
  const safeBase = base.length >= 3 ? base : "blueprint";
  return `${safeBase}-${suffix}`;
}

export interface SchematicServiceDeps {
  getCurrentUser: () => Promise<AuthenticatedUser | null>;
  requireUser: () => Promise<AuthenticatedUser>;
  requireStaff: (
    minimumRole?: StaffRole
  ) => Promise<{ user: AuthenticatedUser; staff: StaffMembershipInfo }>;
  getStaffMembership: (userId?: string) => Promise<StaffMembershipInfo>;
  listSchematicCategoriesDal: typeof listSchematicCategoriesDal;
  getSchematicCategoryBySlugDal: typeof getSchematicCategoryBySlugDal;
  manageSchematicCategoryRpc: typeof manageSchematicCategoryRpc;
  listSchematicsDal: typeof listSchematicsDal;
  getSchematicBySlugDal: typeof getSchematicBySlugDal;
  getSchematicOwnershipDal: typeof getSchematicOwnershipDal;
  listRelatedSchematicsDal: typeof listRelatedSchematicsDal;
  insertSchematicReservationDal: typeof insertSchematicReservationDal;
  finalizeSchematicUploadRpc: typeof finalizeSchematicUploadRpc;
  updateOwnSchematicSubmissionRpc: typeof updateOwnSchematicSubmissionRpc;
  softDeleteSchematicRpc: typeof softDeleteSchematicRpc;
  listMemberUploadsDal: typeof listMemberUploadsDal;
  getSchematicVersionByIdDal: typeof getSchematicVersionByIdDal;
  insertVersionReservationDal: typeof insertVersionReservationDal;
  finalizeSchematicVersionRpc: typeof finalizeSchematicVersionRpc;
  verifyUploadedStorageObject: typeof verifyUploadedStorageObject;
  createSignedSchematicDownloadUrl: typeof createSignedSchematicDownloadUrl;
  createStaffInspectionUrl: typeof createStaffInspectionUrl;
  recordSchematicDownloadRpc: typeof recordSchematicDownloadRpc;
  toggleSchematicFavoriteDal: typeof toggleSchematicFavoriteDal;
  listMemberFavoritesDal: typeof listMemberFavoritesDal;
  insertSchematicReportDal: typeof insertSchematicReportDal;
  listSchematicReportsForStaffDal: typeof listSchematicReportsForStaffDal;
  listSchematicsForModerationDal: typeof listSchematicsForModerationDal;
  listPendingVersionsForStaffDal: typeof listPendingVersionsForStaffDal;
  moderateSchematicRpc: typeof moderateSchematicRpc;
  moderateSchematicVersionRpc: typeof moderateSchematicVersionRpc;
  reviewSchematicReportRpc: typeof reviewSchematicReportRpc;
  listSchematicModerationLogsDal: typeof listSchematicModerationLogsDal;
  rateLimiter?: RateLimiter;
}

export function createSchematicService(deps: SchematicServiceDeps) {
  async function listCategories(options?: {
    includeInactive?: boolean;
  }): Promise<SchematicCategoryItem[]> {
    return deps.listSchematicCategoriesDal(options);
  }

  async function listSchematics(params: {
    search?: string;
    categorySlug?: string;
    version?: string;
    fileFormat?: string;
    sort?: SchematicSortOption;
    page?: number;
    pageSize?: number;
  }): Promise<PaginatedSchematicsResult> {
    const user = await deps.getCurrentUser();
    if (params.search && params.search.trim().length > 0) {
      const rateKey = user
        ? `schematic:search:user:${user.id}`
        : `schematic:search:${await getAnonymousClientIdentifier()}`;
      const limit = user ? 30 : 15;
      const rate = await checkRateLimit(rateKey, limit, 60, {
        limiter: deps.rateLimiter,
        failurePolicy: RATE_LIMIT_FAILURE_POLICIES.schematicSearch,
      });
      if (!rate.allowed) {
        throw new SchematicRepositoryError(
          "Too many schematic searches. Please wait briefly.",
          "RATE_LIMITED"
        );
      }
    }

    let categoryId: string | undefined;
    if (params.categorySlug && params.categorySlug !== "all") {
      const cat = await deps.getSchematicCategoryBySlugDal(params.categorySlug);
      if (!cat) {
        return {
          items: [],
          featured: [],
          totalCount: 0,
          page: 1,
          pageSize: params.pageSize ?? 9,
          totalPages: 1,
        };
      }
      categoryId = cat.id;
    }

    const staff = user ? await deps.getStaffMembership(user.id) : null;

    return deps.listSchematicsDal({
      search: params.search,
      categoryId,
      version: params.version,
      fileFormat: params.fileFormat,
      sort: params.sort,
      page: params.page,
      pageSize: params.pageSize,
      viewerUserId: user?.id ?? null,
      isStaff: Boolean(staff?.isStaff),
    });
  }

  async function getSchematicBySlug(
    slug: string
  ): Promise<SchematicDetail | null> {
    const user = await deps.getCurrentUser();
    const staff = user ? await deps.getStaffMembership(user.id) : null;
    return deps.getSchematicBySlugDal({
      slug,
      viewerUserId: user?.id ?? null,
      isStaff: Boolean(staff?.isStaff),
    });
  }

  async function listRelatedSchematics(
    excludeId: string,
    categoryId: string,
    limit = 3
  ): Promise<SchematicSummary[]> {
    const user = await deps.getCurrentUser();
    return deps.listRelatedSchematicsDal(
      excludeId,
      categoryId,
      user?.id ?? null,
      limit
    );
  }

  async function reserveUploadInternal(
    input: {
      title: string;
      categoryId: string;
      minecraftVersion: string;
      description: string;
      fileName: string;
      fileFormat: SchematicFileFormat;
      fileSize: number;
      width?: number | null;
      height?: number | null;
      length?: number | null;
      blockCount?: number | null;
      previewMimeType?: "image/png" | "image/jpeg" | "image/webp" | null;
      previewSize?: number | null;
    },
    initialStatus: "draft" | "pending_upload"
  ): Promise<UploadReservationResult> {
    const user = await deps.requireUser();
    const rate = await checkRateLimit(`schematic:reserve:${user.id}`, 8, 600, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.schematicReserve,
    });
    if (!rate.allowed) {
      throw new SchematicRepositoryError(
        rate.failureReason
          ? "Upload protection service is temporarily unavailable. Please try again shortly."
          : "Upload reservation limit reached. Please wait before submitting another schematic.",
        "RATE_LIMITED"
      );
    }

    const { valid, extension } = isValidSchematicFilename(input.fileName);
    if (!valid || extension !== input.fileFormat) {
      throw new SchematicRepositoryError(
        "File extension must match one of .schem, .schematic, or .litematic.",
        "INVALID_FILE"
      );
    }

    if (input.fileSize <= 0 || input.fileSize > SCHEMATIC_MAX_FILE_BYTES) {
      throw new SchematicRepositoryError(
        "Schematic file must be between 1 byte and 10 MB.",
        "INVALID_FILE"
      );
    }

    let previewPath: string | null = null;
    if (input.previewMimeType) {
      if (
        !input.previewSize ||
        input.previewSize <= 0 ||
        input.previewSize > PREVIEW_MAX_FILE_BYTES
      ) {
        throw new SchematicRepositoryError(
          "Preview image must be PNG, JPEG, or WebP under 5 MB.",
          "INVALID_FILE"
        );
      }
      const previewExt = previewExtensionFromMime(input.previewMimeType);
      const schematicUuid = randomUUID();
      const previewUuid = randomUUID();
      const fileUuid = randomUUID();
      const filePath = `${user.id}/${schematicUuid}/${fileUuid}${extension}`;
      previewPath = `${user.id}/${schematicUuid}/${previewUuid}.${previewExt}`;

      const slug = buildSchematicSlug(input.title);
      const created = await deps.insertSchematicReservationDal({
        id: schematicUuid,
        authorId: user.id,
        categoryId: input.categoryId,
        title: input.title.trim(),
        slug,
        description: input.description.trim(),
        minecraftVersion: input.minecraftVersion.trim(),
        fileFormat: extension,
        filePath,
        previewPath,
        width: input.width ?? null,
        height: input.height ?? null,
        length: input.length ?? null,
        blockCount: input.blockCount ?? null,
        status: initialStatus,
      });

      return {
        schematicId: created.id,
        slug: created.slug,
        filePath,
        previewPath,
        maxSchematicBytes: SCHEMATIC_MAX_FILE_BYTES,
        maxPreviewBytes: PREVIEW_MAX_FILE_BYTES,
      };
    }

    const schematicId = randomUUID();
    const filePath = `${user.id}/${schematicId}/${randomUUID()}${extension}`;
    const slug = buildSchematicSlug(input.title);

    const created = await deps.insertSchematicReservationDal({
      id: schematicId,
      authorId: user.id,
      categoryId: input.categoryId,
      title: input.title.trim(),
      slug,
      description: input.description.trim(),
      minecraftVersion: input.minecraftVersion.trim(),
      fileFormat: extension,
      filePath,
      previewPath: null,
      width: input.width ?? null,
      height: input.height ?? null,
      length: input.length ?? null,
      blockCount: input.blockCount ?? null,
      status: initialStatus,
    });

    return {
      schematicId: created.id,
      slug: created.slug,
      filePath,
      previewPath: null,
      maxSchematicBytes: SCHEMATIC_MAX_FILE_BYTES,
      maxPreviewBytes: PREVIEW_MAX_FILE_BYTES,
    };
  }

  async function createSchematicDraft(
    input: Parameters<typeof reserveUploadInternal>[0]
  ): Promise<UploadReservationResult> {
    return reserveUploadInternal(input, "draft");
  }

  async function reserveSchematicUpload(
    input: Parameters<typeof reserveUploadInternal>[0]
  ): Promise<UploadReservationResult> {
    return reserveUploadInternal(input, "pending_upload");
  }

  async function finalizeSchematicUpload(schematicId: string) {
    const user = await deps.requireUser();
    const rate = await checkRateLimit(`schematic:finalize:${user.id}`, 10, 600, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.schematicFinalize,
    });
    if (!rate.allowed) {
      throw new SchematicRepositoryError(
        rate.failureReason
          ? "Upload verification protection is temporarily unavailable. Please retry shortly."
          : "Upload finalization rate limit reached.",
        "RATE_LIMITED"
      );
    }

    const record = await deps.getSchematicOwnershipDal(schematicId);
    if (!record || record.deletedAt) {
      throw new AuthorizationError("Schematic submission not found.", 404);
    }
    if (record.authorId !== user.id) {
      throw new AuthorizationError(
        "You can only finalize your own schematic submissions.",
        403
      );
    }
    if (record.status !== "pending_upload" && record.status !== "draft") {
      throw new SchematicRepositoryError(
        "This submission has already been finalized or moderated.",
        "FORBIDDEN"
      );
    }
    if (!isValidUserSchematicPath(user.id, record.filePath)) {
      throw new SchematicRepositoryError(
        "Invalid reserved storage path.",
        "INVALID_FILE"
      );
    }

    const uploadedFile = await deps.verifyUploadedStorageObject({
      bucket: "schematics",
      objectPath: record.filePath,
      maxBytes: SCHEMATIC_MAX_FILE_BYTES,
      allowedMimeTypes: SCHEMATIC_ALLOWED_MIME_TYPES,
    });

    if (!uploadedFile.exists) {
      throw new SchematicRepositoryError(
        "Uploaded schematic binary was not found or failed size/type validation.",
        "INVALID_FILE"
      );
    }

    if (record.previewPath) {
      if (!isValidUserPreviewPath(user.id, record.previewPath)) {
        throw new SchematicRepositoryError(
          "Invalid preview storage path.",
          "INVALID_FILE"
        );
      }
      const previewObj = await deps.verifyUploadedStorageObject({
        bucket: "schematic_previews",
        objectPath: record.previewPath,
        maxBytes: PREVIEW_MAX_FILE_BYTES,
        allowedMimeTypes: PREVIEW_ALLOWED_MIME_TYPES,
      });
      if (!previewObj.exists) {
        throw new SchematicRepositoryError(
          "Uploaded preview image was not found or failed PNG/JPEG/WebP validation.",
          "INVALID_FILE"
        );
      }
    }

    return deps.finalizeSchematicUploadRpc({
      schematicId,
      verifiedSize: uploadedFile.size,
    });
  }

  async function updateSchematicMetadata(input: {
    schematicId: string;
    categoryId: string;
    title: string;
    description: string;
    minecraftVersion: string;
    width?: number | null;
    height?: number | null;
    length?: number | null;
    blockCount?: number | null;
    targetStatus?: "draft" | "pending_review" | null;
  }) {
    const user = await deps.requireUser();
    const record = await deps.getSchematicOwnershipDal(input.schematicId);
    if (!record || record.deletedAt) {
      throw new AuthorizationError("Schematic not found.", 404);
    }
    if (record.authorId !== user.id) {
      throw new AuthorizationError(
        "You can only edit your own schematics.",
        403
      );
    }

    return deps.updateOwnSchematicSubmissionRpc({
      schematicId: input.schematicId,
      categoryId: input.categoryId,
      title: input.title,
      description: input.description,
      minecraftVersion: input.minecraftVersion,
      width: input.width ?? null,
      height: input.height ?? null,
      length: input.length ?? null,
      blockCount: input.blockCount ?? null,
      targetStatus: input.targetStatus ?? null,
    });
  }

  async function submitSchematicForReview(schematicId: string) {
    return finalizeSchematicUpload(schematicId);
  }

  async function reserveSchematicVersion(input: {
    schematicId: string;
    versionLabel: string;
    changelog?: string | null;
    fileName: string;
    fileFormat: SchematicFileFormat;
    fileSize: number;
  }): Promise<VersionReservationResult> {
    const user = await deps.requireUser();
    const rate = await checkRateLimit(`schematic:reserve:${user.id}`, 8, 600, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.schematicReserve,
    });
    if (!rate.allowed) {
      throw new SchematicRepositoryError(
        rate.failureReason
          ? "Upload protection service is temporarily unavailable. Please try again shortly."
          : "Upload reservation limit reached.",
        "RATE_LIMITED"
      );
    }

    const parent = await deps.getSchematicOwnershipDal(input.schematicId);
    if (!parent || parent.deletedAt) {
      throw new AuthorizationError("Parent schematic not found.", 404);
    }
    if (parent.authorId !== user.id) {
      throw new AuthorizationError(
        "Only the schematic author can upload a new version.",
        403
      );
    }

    const { valid, extension } = isValidSchematicFilename(input.fileName);
    if (!valid || extension !== input.fileFormat) {
      throw new SchematicRepositoryError(
        "Version file must match .schem, .schematic, or .litematic.",
        "INVALID_FILE"
      );
    }
    if (input.fileSize <= 0 || input.fileSize > SCHEMATIC_MAX_FILE_BYTES) {
      throw new SchematicRepositoryError(
        "Schematic version exceeds the 10 MB limit.",
        "INVALID_FILE"
      );
    }

    const versionId = randomUUID();
    const filePath = `${user.id}/${parent.id}/${randomUUID()}${extension}`;

    await deps.insertVersionReservationDal({
      id: versionId,
      schematicId: parent.id,
      versionLabel: input.versionLabel.trim(),
      filePath,
      fileFormat: extension,
      changelog: input.changelog?.trim() || null,
      uploadedBy: user.id,
    });

    return {
      versionId,
      schematicId: parent.id,
      filePath,
      maxSchematicBytes: SCHEMATIC_MAX_FILE_BYTES,
    };
  }

  async function finalizeSchematicVersion(versionId: string) {
    const user = await deps.requireUser();
    const rate = await checkRateLimit(`schematic:finalize:${user.id}`, 10, 600, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.schematicFinalize,
    });
    if (!rate.allowed) {
      throw new SchematicRepositoryError(
        rate.failureReason
          ? "Upload verification protection is temporarily unavailable. Please retry shortly."
          : "Finalization rate limit reached.",
        "RATE_LIMITED"
      );
    }

    const ver = await deps.getSchematicVersionByIdDal(versionId);
    if (!ver) {
      throw new AuthorizationError("Schematic version not found.", 404);
    }
    if (ver.uploadedBy !== user.id) {
      throw new AuthorizationError(
        "You do not own this schematic version.",
        403
      );
    }
    if (ver.status !== "pending_upload") {
      throw new SchematicRepositoryError(
        "Version upload has already been finalized.",
        "FORBIDDEN"
      );
    }
    if (!isValidUserSchematicPath(user.id, ver.filePath)) {
      throw new SchematicRepositoryError(
        "Invalid version storage path.",
        "INVALID_FILE"
      );
    }

    const uploadedFile = await deps.verifyUploadedStorageObject({
      bucket: "schematics",
      objectPath: ver.filePath,
      maxBytes: SCHEMATIC_MAX_FILE_BYTES,
      allowedMimeTypes: SCHEMATIC_ALLOWED_MIME_TYPES,
    });
    if (!uploadedFile.exists) {
      throw new SchematicRepositoryError(
        "Uploaded version binary was not found in private storage.",
        "INVALID_FILE"
      );
    }

    return deps.finalizeSchematicVersionRpc({
      versionId,
      verifiedSize: uploadedFile.size,
    });
  }

  async function deleteSchematic(schematicId: string): Promise<boolean> {
    const user = await deps.requireUser();
    const record = await deps.getSchematicOwnershipDal(schematicId);
    if (!record || record.deletedAt) {
      throw new AuthorizationError("Schematic not found.", 404);
    }
    if (record.authorId !== user.id) {
      throw new AuthorizationError(
        "You can only delete your own schematics.",
        403
      );
    }

    return deps.softDeleteSchematicRpc(schematicId);
  }

  async function toggleSchematicFavorite(
    schematicId: string
  ): Promise<{ favorited: boolean }> {
    const user = await deps.requireUser();
    const rate = await checkRateLimit(`schematic:fav:${user.id}`, 60, 60, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.schematicFavorite,
    });
    if (!rate.allowed) {
      throw new SchematicRepositoryError(
        "Favorite rate limit reached.",
        "RATE_LIMITED"
      );
    }
    return deps.toggleSchematicFavoriteDal(schematicId, user.id);
  }

  async function reportSchematic(input: {
    schematicId: string;
    reason: string;
    description?: string | null;
  }): Promise<{ id: string }> {
    const user = await deps.requireUser();
    const rate = await checkRateLimit(`schematic:report:${user.id}`, 8, 300, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.schematicReport,
    });
    if (!rate.allowed) {
      throw new SchematicRepositoryError(
        rate.failureReason
          ? "Report submission protection is temporarily unavailable. Retry shortly."
          : "Report limit reached. Please wait before submitting another report.",
        "RATE_LIMITED"
      );
    }
    return deps.insertSchematicReportDal({
      schematicId: input.schematicId,
      reporterId: user.id,
      reason: input.reason.trim(),
      description: input.description?.trim() || null,
    });
  }

  async function requestSchematicDownload(schematicId: string): Promise<{
    signedUrl: string;
    downloadCount: number;
    filename: string;
  }> {
    const user = await deps.requireUser();
    const rate = await checkRateLimit(`schematic:download:${user.id}`, 20, 300, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.schematicDownload,
    });
    if (!rate.allowed) {
      throw new SchematicRepositoryError(
        rate.failureReason
          ? "Download protection service is temporarily unavailable. Retry shortly."
          : "Download rate limit reached. Please wait briefly.",
        "RATE_LIMITED"
      );
    }

    const record = await deps.getSchematicOwnershipDal(schematicId);
    if (!record || record.deletedAt) {
      throw new AuthorizationError("Schematic not found.", 404);
    }

    if (record.status !== "approved") {
      throw new AuthorizationError(
        "Only approved schematics can be downloaded.",
        403
      );
    }

    const staff = await deps.getStaffMembership(user.id);
    const downloadFilename = `${record.slug}${record.fileFormat}`;

    const signedUrl = await deps.createSignedSchematicDownloadUrl({
      authorId: record.authorId,
      filePath: record.filePath,
      status: record.status,
      deletedAt: record.deletedAt,
      viewerUserId: user.id,
      isStaff: staff.isStaff,
      downloadFilename,
    });

    if (!signedUrl) {
      throw new SchematicRepositoryError(
        "Unable to generate a temporary download link for this schematic.",
        "NOT_FOUND"
      );
    }

    // Only increment counter AFTER signed URL generation succeeds
    const downloadCount = await deps.recordSchematicDownloadRpc({
      schematicId: record.id,
    });

    return {
      signedUrl,
      downloadCount,
      filename: downloadFilename,
    };
  }

  async function inspectPendingSchematicFile(schematicId: string): Promise<{
    signedUrl: string;
    filename: string;
  }> {
    await deps.requireStaff("moderator");
    const record = await deps.getSchematicOwnershipDal(schematicId);
    if (!record || record.deletedAt) {
      throw new AuthorizationError("Schematic not found.", 404);
    }

    const filename = `${record.slug}${record.fileFormat}`;
    const signedUrl = await deps.createStaffInspectionUrl({
      authorId: record.authorId,
      filePath: record.filePath,
      downloadFilename: filename,
    });

    if (!signedUrl) {
      throw new SchematicRepositoryError(
        "Unable to generate an inspection link for this file.",
        "NOT_FOUND"
      );
    }

    return { signedUrl, filename };
  }

  async function listMemberUploads(): Promise<SchematicSummary[]> {
    const user = await deps.requireUser();
    return deps.listMemberUploadsDal(user.id);
  }

  async function listMemberFavorites(): Promise<SchematicSummary[]> {
    const user = await deps.requireUser();
    return deps.listMemberFavoritesDal(user.id);
  }

  async function listModerationQueueData(): Promise<{
    schematics: SchematicSummary[];
    pendingVersions: Awaited<ReturnType<typeof listPendingVersionsForStaffDal>>;
    reports: SchematicReportItem[];
    logs: SchematicModerationLogItem[];
  }> {
    const { user } = await deps.requireStaff("moderator");
    const [schematics, pendingVersions, reports, logs] = await Promise.all([
      deps.listSchematicsForModerationDal(user.id),
      deps.listPendingVersionsForStaffDal(),
      deps.listSchematicReportsForStaffDal({ statusFilter: "all" }),
      deps.listSchematicModerationLogsDal(),
    ]);
    return { schematics, pendingVersions, reports, logs };
  }

  async function moderateSchematic(input: {
    schematicId: string;
    action: SchematicModerationAction;
    reason?: string | null;
  }) {
    const { user, staff } = await deps.requireStaff("moderator");
    const rate = await checkRateLimit(`schematic:mod:${user.id}`, 60, 60, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.schematicModeration,
    });
    if (!rate.allowed) {
      throw new SchematicRepositoryError(
        "Moderation protection check failed or rate limit reached. Retry shortly.",
        "RATE_LIMITED"
      );
    }
    const existing = await deps.getSchematicOwnershipDal(input.schematicId);
    if (!existing || existing.deletedAt) {
      throw new AuthorizationError("Schematic not found.", 404);
    }
    if (
      input.action === "approve" &&
      existing.authorId === user.id &&
      staff.highestRole !== "owner"
    ) {
      throw new AuthorizationError(
        "You cannot approve your own schematic submission.",
        403
      );
    }
    return deps.moderateSchematicRpc(input);
  }

  async function moderateSchematicVersion(input: {
    versionId: string;
    action: "approve" | "reject";
    reason?: string | null;
  }) {
    const { user } = await deps.requireStaff("moderator");
    const rate = await checkRateLimit(`schematic:mod:${user.id}`, 60, 60, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.schematicModeration,
    });
    if (!rate.allowed) {
      throw new SchematicRepositoryError(
        "Moderation protection check failed or rate limit reached. Retry shortly.",
        "RATE_LIMITED"
      );
    }
    return deps.moderateSchematicVersionRpc(input);
  }

  async function reviewSchematicReport(input: {
    reportId: string;
    status: Exclude<SchematicReportStatus, "pending">;
    reason?: string | null;
  }) {
    const { user } = await deps.requireStaff("moderator");
    const rate = await checkRateLimit(`schematic:mod:${user.id}`, 60, 60, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.schematicModeration,
    });
    if (!rate.allowed) {
      throw new SchematicRepositoryError(
        "Moderation protection check failed or rate limit reached. Retry shortly.",
        "RATE_LIMITED"
      );
    }
    return deps.reviewSchematicReportRpc(input);
  }

  async function manageSchematicCategory(input: {
    categoryId: string;
    name: string;
    description?: string | null;
    isActive: boolean;
  }) {
    const { user } = await deps.requireStaff("admin");
    const rate = await checkRateLimit(`schematic:mod:${user.id}`, 60, 60, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.schematicModeration,
    });
    if (!rate.allowed) {
      throw new SchematicRepositoryError(
        "Moderation protection check failed or rate limit reached. Retry shortly.",
        "RATE_LIMITED"
      );
    }
    return deps.manageSchematicCategoryRpc(input);
  }

  return {
    listCategories,
    listSchematics,
    getSchematicBySlug,
    listRelatedSchematics,
    createSchematicDraft,
    reserveSchematicUpload,
    finalizeSchematicUpload,
    updateSchematicMetadata,
    submitSchematicForReview,
    reserveSchematicVersion,
    finalizeSchematicVersion,
    deleteSchematic,
    toggleSchematicFavorite,
    reportSchematic,
    requestSchematicDownload,
    inspectPendingSchematicFile,
    listMemberUploads,
    listMemberFavorites,
    listModerationQueueData,
    moderateSchematic,
    moderateSchematicVersion,
    reviewSchematicReport,
    manageSchematicCategory,
  };
}

const defaultSchematicService = createSchematicService({
  getCurrentUser,
  requireUser,
  requireStaff,
  getStaffMembership,
  listSchematicCategoriesDal,
  getSchematicCategoryBySlugDal,
  manageSchematicCategoryRpc,
  listSchematicsDal,
  getSchematicBySlugDal,
  getSchematicOwnershipDal,
  listRelatedSchematicsDal,
  insertSchematicReservationDal,
  finalizeSchematicUploadRpc,
  updateOwnSchematicSubmissionRpc,
  softDeleteSchematicRpc,
  listMemberUploadsDal,
  getSchematicVersionByIdDal,
  insertVersionReservationDal,
  finalizeSchematicVersionRpc,
  verifyUploadedStorageObject,
  createSignedSchematicDownloadUrl,
  createStaffInspectionUrl,
  recordSchematicDownloadRpc,
  toggleSchematicFavoriteDal,
  listMemberFavoritesDal,
  insertSchematicReportDal,
  listSchematicReportsForStaffDal,
  listSchematicsForModerationDal,
  listPendingVersionsForStaffDal,
  moderateSchematicRpc,
  moderateSchematicVersionRpc,
  reviewSchematicReportRpc,
  listSchematicModerationLogsDal,
});

export const listSchematicCategories = defaultSchematicService.listCategories;
export const listSchematics = defaultSchematicService.listSchematics;
export const getSchematicBySlug = defaultSchematicService.getSchematicBySlug;
export const listRelatedSchematics =
  defaultSchematicService.listRelatedSchematics;
export const createSchematicDraft =
  defaultSchematicService.createSchematicDraft;
export const reserveSchematicUpload =
  defaultSchematicService.reserveSchematicUpload;
export const finalizeSchematicUpload =
  defaultSchematicService.finalizeSchematicUpload;
export const updateSchematicMetadata =
  defaultSchematicService.updateSchematicMetadata;
export const submitSchematicForReview =
  defaultSchematicService.submitSchematicForReview;
export const reserveSchematicVersion =
  defaultSchematicService.reserveSchematicVersion;
export const finalizeSchematicVersion =
  defaultSchematicService.finalizeSchematicVersion;
export const deleteSchematic = defaultSchematicService.deleteSchematic;
export const toggleSchematicFavorite =
  defaultSchematicService.toggleSchematicFavorite;
export const reportSchematic = defaultSchematicService.reportSchematic;
export const requestSchematicDownload =
  defaultSchematicService.requestSchematicDownload;
export const inspectPendingSchematicFile =
  defaultSchematicService.inspectPendingSchematicFile;
export const listMemberUploads = defaultSchematicService.listMemberUploads;
export const listMemberFavorites = defaultSchematicService.listMemberFavorites;
export const listModerationQueueData =
  defaultSchematicService.listModerationQueueData;
export const moderateSchematic = defaultSchematicService.moderateSchematic;
export const moderateSchematicVersion =
  defaultSchematicService.moderateSchematicVersion;
export const reviewSchematicReport =
  defaultSchematicService.reviewSchematicReport;
export const manageSchematicCategory =
  defaultSchematicService.manageSchematicCategory;
