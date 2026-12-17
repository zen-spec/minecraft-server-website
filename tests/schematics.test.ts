import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  createSchematicService,
  type SchematicServiceDeps,
} from "../src/features/schematics/services/schematic-service";
import {
  isValidSchematicFilename,
  isValidUserPreviewPath,
  isValidUserSchematicPath,
  PREVIEW_MAX_FILE_BYTES,
  reserveSchematicUploadSchema,
  SCHEMATIC_MAX_FILE_BYTES,
  schematicListQuerySchema,
} from "../src/features/schematics/schemas/schematic-schemas";
import {
  createPreviewSignedUrlResolver,
  DOWNLOAD_SIGNED_URL_TTL_SECONDS,
  PREVIEW_SIGNED_URL_TTL_SECONDS,
} from "../src/server/dal/schematic-storage";
import { SchematicRepositoryError } from "../src/server/dal/schematic-errors";
import { AuthorizationError } from "../src/lib/security/authorization";
import {
  checkRateLimit,
  createUpstashRestRateLimiter,
  unconfiguredRateLimiter,
} from "../src/lib/security/rate-limit";
import type { AuthenticatedUser, StaffMembershipInfo } from "../src/types/auth";

const NOW_ISO = "2026-12-16T00:00:00.000Z";

const USER_A: AuthenticatedUser = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "usera@example.com",
  name: "Builder A",
  emailVerified: true,
  createdAt: NOW_ISO,
};

const USER_B: AuthenticatedUser = {
  id: "22222222-2222-4222-8222-222222222222",
  email: "userb@example.com",
  name: "Builder B",
  emailVerified: true,
  createdAt: NOW_ISO,
};

const MOD_USER: AuthenticatedUser = {
  id: "33333333-3333-4333-8333-333333333333",
  email: "mod@example.com",
  name: "Moderator",
  emailVerified: true,
  createdAt: NOW_ISO,
};

const OWNER_USER: AuthenticatedUser = {
  id: "44444444-4444-4444-8444-444444444444",
  email: "owner@example.com",
  name: "Owner",
  emailVerified: true,
  createdAt: NOW_ISO,
};

const CAT_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const SCHEMATIC_A_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const VERSION_A_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const FILE_PATH_A = `${USER_A.id}/${SCHEMATIC_A_ID}/dddddddd-dddd-4ddd-8ddd-dddddddddddd.litematic`;

function buildMockSchematicDeps(overrides: {
  currentUser: AuthenticatedUser | null;
  staffInfo?: StaffMembershipInfo;
  schematicStatus?: string;
  objectExists?: boolean;
  signSucceeds?: boolean;
}) {
  let recordedDownloads = 0;
  let lastSignedTtl = DOWNLOAD_SIGNED_URL_TTL_SECONDS;
  const deletedIds: string[] = [];

  const staffInfo: StaffMembershipInfo = overrides.staffInfo ?? {
    isStaff: false,
    role: "member",
    highestRole: null,
  };

  const deps: SchematicServiceDeps = {
    getCurrentUser: async () => overrides.currentUser,
    requireUser: async () => {
      if (!overrides.currentUser) {
        throw new AuthorizationError("Authentication required.", 401);
      }
      return overrides.currentUser;
    },
    requireStaff: async (minRole = "moderator") => {
      if (!overrides.currentUser) {
        throw new AuthorizationError("Authentication required.", 401);
      }
      const rank: Record<string, number> = {
        moderator: 1,
        admin: 2,
        owner: 3,
      };
      const curRank = staffInfo.highestRole ? rank[staffInfo.highestRole] : 0;
      if (!staffInfo.isStaff || curRank < rank[minRole]) {
        throw new AuthorizationError("Forbidden: staff role required.", 403);
      }
      return { user: overrides.currentUser, staff: staffInfo };
    },
    getStaffMembership: async () => staffInfo,
    listSchematicCategoriesDal: async () => [],
    getSchematicCategoryBySlugDal: async () => null,
    manageSchematicCategoryRpc: async (input) => ({
      id: input.categoryId,
      name: input.name,
      slug: "farms",
      description: input.description ?? null,
      icon: "wheat",
      displayOrder: 1,
      isActive: input.isActive,
    }),
    listSchematicsDal: async () => ({
      items: [],
      featured: [],
      totalCount: 0,
      page: 1,
      pageSize: 9,
      totalPages: 1,
    }),
    getSchematicBySlugDal: async () => null,
    getSchematicOwnershipDal: async (id) =>
      id === SCHEMATIC_A_ID
        ? {
            id: SCHEMATIC_A_ID,
            slug: "harbor-warehouse-abc123",
            authorId: USER_A.id,
            status: overrides.schematicStatus ?? "approved",
            filePath: FILE_PATH_A,
            fileFormat: ".litematic",
            previewPath: null,
            deletedAt: null,
          }
        : null,
    listRelatedSchematicsDal: async () => [],
    insertSchematicReservationDal: async (input) => ({
      id: input.id,
      slug: input.slug,
    }),
    finalizeSchematicUploadRpc: async (params) => ({
      id: params.schematicId,
      author_id: USER_A.id,
      category_id: CAT_ID,
      title: "Harbor Warehouse",
      slug: "harbor-warehouse-abc123",
      description: "Clean warehouse description text.",
      minecraft_version: "1.21.4",
      file_format: ".litematic",
      file_path: FILE_PATH_A,
      preview_path: null,
      file_size: params.verifiedSize,
      width: 20,
      height: 16,
      length: 20,
      block_count: 2500,
      status: "pending_review",
      rejection_reason: null,
      is_featured: false,
      download_count: 0,
      favorite_count: 0,
      search_tsv: null,
      created_at: NOW_ISO,
      updated_at: NOW_ISO,
      submitted_at: NOW_ISO,
      published_at: null,
      deleted_at: null,
    }),
    updateOwnSchematicSubmissionRpc: async (input) => ({
      id: input.schematicId,
      author_id: USER_A.id,
      category_id: input.categoryId,
      title: input.title,
      slug: "harbor-warehouse-abc123",
      description: input.description,
      minecraft_version: input.minecraftVersion,
      file_format: ".litematic",
      file_path: FILE_PATH_A,
      preview_path: null,
      file_size: 4096,
      width: input.width,
      height: input.height,
      length: input.length,
      block_count: input.blockCount,
      status: input.targetStatus ?? "approved",
      rejection_reason: null,
      is_featured: false,
      download_count: 0,
      favorite_count: 0,
      search_tsv: null,
      created_at: NOW_ISO,
      updated_at: NOW_ISO,
      submitted_at: NOW_ISO,
      published_at: NOW_ISO,
      deleted_at: null,
    }),
    softDeleteSchematicRpc: async (id) => {
      deletedIds.push(id);
      return true;
    },
    listMemberUploadsDal: async () => [],
    getSchematicVersionByIdDal: async () => ({
      id: VERSION_A_ID,
      schematicId: SCHEMATIC_A_ID,
      filePath: FILE_PATH_A,
      fileFormat: ".litematic",
      uploadedBy: USER_A.id,
      status: "pending_upload",
    }),
    insertVersionReservationDal: async (input) => ({ id: input.id }),
    finalizeSchematicVersionRpc: async (params) => ({
      id: params.versionId,
      schematic_id: SCHEMATIC_A_ID,
      version_label: "1.1.0",
      file_path: FILE_PATH_A,
      file_format: ".litematic",
      file_size: params.verifiedSize,
      changelog: null,
      uploaded_by: USER_A.id,
      status: "pending_review",
      rejection_reason: null,
      reviewed_by: null,
      reviewed_at: null,
      created_at: NOW_ISO,
    }),
    verifyUploadedStorageObject: async () =>
      overrides.objectExists === false
        ? { exists: false, size: 0, mimeType: null }
        : { exists: true, size: 8192, mimeType: "application/octet-stream" },
    createSignedSchematicDownloadUrl: async (params) => {
      if (params.status !== "approved" || overrides.signSucceeds === false) {
        return null;
      }
      lastSignedTtl = DOWNLOAD_SIGNED_URL_TTL_SECONDS;
      return `https://example.supabase.co/storage/v1/object/sign/schematics/${params.filePath}?token=mock&ttl=${lastSignedTtl}`;
    },
    createStaffInspectionUrl: async () =>
      "https://example.supabase.co/storage/v1/object/sign/schematics/inspect?token=mod",
    recordSchematicDownloadRpc: async () => {
      recordedDownloads += 1;
      return recordedDownloads;
    },
    toggleSchematicFavoriteDal: async () => ({ favorited: true }),
    listMemberFavoritesDal: async () => [],
    insertSchematicReportDal: async () => ({
      id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
    }),
    listSchematicReportsForStaffDal: async () => [],
    listSchematicsForModerationDal: async () => [],
    listPendingVersionsForStaffDal: async () => [],
    moderateSchematicRpc: async (input) => ({
      id: input.schematicId,
      author_id: USER_A.id,
      category_id: CAT_ID,
      title: "Harbor Warehouse",
      slug: "harbor-warehouse-abc123",
      description: "Clean warehouse description text.",
      minecraft_version: "1.21.4",
      file_format: ".litematic",
      file_path: FILE_PATH_A,
      preview_path: null,
      file_size: 4096,
      width: 20,
      height: 16,
      length: 20,
      block_count: 2500,
      status: input.action === "approve" ? "approved" : "rejected",
      rejection_reason: input.reason ?? null,
      is_featured: input.action === "feature",
      download_count: 0,
      favorite_count: 0,
      search_tsv: null,
      created_at: NOW_ISO,
      updated_at: NOW_ISO,
      submitted_at: NOW_ISO,
      published_at: NOW_ISO,
      deleted_at: null,
    }),
    moderateSchematicVersionRpc: async (input) => ({
      id: input.versionId,
      schematic_id: SCHEMATIC_A_ID,
      version_label: "1.1.0",
      file_path: FILE_PATH_A,
      file_format: ".litematic",
      file_size: 4096,
      changelog: null,
      uploaded_by: USER_A.id,
      status: input.action === "approve" ? "approved" : "rejected",
      rejection_reason: input.reason ?? null,
      reviewed_by: MOD_USER.id,
      reviewed_at: NOW_ISO,
      created_at: NOW_ISO,
    }),
    reviewSchematicReportRpc: async (input) => ({
      id: input.reportId,
      schematic_id: SCHEMATIC_A_ID,
      reporter_id: USER_B.id,
      reason: "Broken file",
      description: null,
      status: input.status,
      reviewed_by: MOD_USER.id,
      reviewed_at: NOW_ISO,
      created_at: NOW_ISO,
    }),
    listSchematicModerationLogsDal: async () => [],
  };

  return {
    deps,
    getRecordedDownloads: () => recordedDownloads,
    deletedIds,
  };
}

describe("Schematic File & Path Validation", () => {
  it("accepts only .schem, .schematic, and .litematic extensions and rejects executables/archives/traversal", () => {
    assert.equal(isValidSchematicFilename("iron-farm.litematic").valid, true);
    assert.equal(isValidSchematicFilename("spawn.schem").extension, ".schem");
    assert.equal(isValidSchematicFilename("old.schematic").extension, ".schematic");

    assert.equal(isValidSchematicFilename("malware.exe").valid, false);
    assert.equal(isValidSchematicFilename("payload.zip").valid, false);
    assert.equal(isValidSchematicFilename("script.sh").valid, false);
    assert.equal(isValidSchematicFilename("../secret.schem").valid, false);
    assert.equal(isValidSchematicFilename("dir/file.litematic").valid, false);
  });

  it("enforces owner-scoped server-generated paths and blocks arbitrary or cross-user paths", () => {
    const validPath = `${USER_A.id}/${SCHEMATIC_A_ID}/dddddddd-dddd-4ddd-8ddd-dddddddddddd.litematic`;
    assert.equal(isValidUserSchematicPath(USER_A.id, validPath), true);
    assert.equal(isValidUserSchematicPath(USER_B.id, validPath), false);
    assert.equal(isValidUserSchematicPath(USER_A.id, `${USER_A.id}/../evil.litematic`), false);
    assert.equal(isValidUserSchematicPath(USER_A.id, `${USER_A.id}/custom-name.litematic`), false);

    const validPreview = `${USER_A.id}/${SCHEMATIC_A_ID}/dddddddd-dddd-4ddd-8ddd-dddddddddddd.webp`;
    assert.equal(isValidUserPreviewPath(USER_A.id, validPreview), true);
    assert.equal(
      isValidUserPreviewPath(
        USER_A.id,
        `${USER_A.id}/${SCHEMATIC_A_ID}/dddddddd-dddd-4ddd-8ddd-dddddddddddd.svg`
      ),
      false
    );
  });

  it("rejects oversized schematics, oversized previews, SVG previews, and unknown fields", () => {
    const oversized = reserveSchematicUploadSchema.safeParse({
      title: "Valid Build Title",
      categoryId: CAT_ID,
      minecraftVersion: "1.21.4",
      description: "Detailed survival notes spanning over twenty characters.",
      fileName: "build.litematic",
      fileFormat: ".litematic",
      fileSize: SCHEMATIC_MAX_FILE_BYTES + 1,
    });
    assert.equal(oversized.success, false);

    const svgPreview = reserveSchematicUploadSchema.safeParse({
      title: "Valid Build Title",
      categoryId: CAT_ID,
      minecraftVersion: "1.21.4",
      description: "Detailed survival notes spanning over twenty characters.",
      fileName: "build.litematic",
      fileFormat: ".litematic",
      fileSize: 2048,
      previewMimeType: "image/svg+xml",
      previewSize: 1024,
    });
    assert.equal(svgPreview.success, false);

    const oversizedPreview = reserveSchematicUploadSchema.safeParse({
      title: "Valid Build Title",
      categoryId: CAT_ID,
      minecraftVersion: "1.21.4",
      description: "Detailed survival notes spanning over twenty characters.",
      fileName: "build.litematic",
      fileFormat: ".litematic",
      fileSize: 2048,
      previewMimeType: "image/png",
      previewSize: PREVIEW_MAX_FILE_BYTES + 1,
    });
    assert.equal(oversizedPreview.success, false);

    const queryParsed = schematicListQuerySchema.parse({
      search: "  storage ",
      fileFormat: ".litematic",
      sort: "most-downloaded",
      page: "3",
    });
    assert.equal(queryParsed.search, "storage");
    assert.equal(queryParsed.fileFormat, ".litematic");
    assert.equal(queryParsed.sort, "most-downloaded");
    assert.equal(queryParsed.page, 3);
  });
});

describe("Schematic Authentication, Ownership & Moderation (Mocked Unit)", () => {
  it("denies anonymous uploads, favorites, reports, and downloads", async () => {
    const { deps } = buildMockSchematicDeps({ currentUser: null });
    const service = createSchematicService(deps);

    await assert.rejects(
      () =>
        service.reserveSchematicUpload({
          title: "Anonymous Build",
          categoryId: CAT_ID,
          minecraftVersion: "1.21.4",
          description: "Testing anonymous upload rejection behavior.",
          fileName: "anon.litematic",
          fileFormat: ".litematic",
          fileSize: 1024,
        }),
      (err: unknown) => err instanceof AuthorizationError && err.status === 401
    );

    await assert.rejects(
      () => service.requestSchematicDownload(SCHEMATIC_A_ID),
      (err: unknown) => err instanceof AuthorizationError && err.status === 401
    );

    await assert.rejects(
      () => service.toggleSchematicFavorite(SCHEMATIC_A_ID),
      (err: unknown) => err instanceof AuthorizationError && err.status === 401
    );

    await assert.rejects(
      () => service.reportSchematic({ schematicId: SCHEMATIC_A_ID, reason: "Broken" }),
      (err: unknown) => err instanceof AuthorizationError && err.status === 401
    );
  });

  it("generates server-scoped paths for User A and blocks User B from editing, finalizing, versioning, or deleting User A's schematic", async () => {
    const { deps: depsA, deletedIds } = buildMockSchematicDeps({
      currentUser: USER_A,
      schematicStatus: "pending_upload",
    });
    const serviceA = createSchematicService(depsA);

    const reserved = await serviceA.reserveSchematicUpload({
      title: "Harbor Storage",
      categoryId: CAT_ID,
      minecraftVersion: "1.21.4",
      description: "Multi-chest coastal storage blueprint.",
      fileName: "my-harbor.litematic",
      fileFormat: ".litematic",
      fileSize: 4096,
      previewMimeType: "image/webp",
      previewSize: 20000,
    });

    assert.equal(reserved.filePath.startsWith(`${USER_A.id}/${reserved.schematicId}/`), true);
    assert.equal(reserved.filePath.endsWith(".litematic"), true);
    assert.ok(reserved.previewPath?.startsWith(`${USER_A.id}/${reserved.schematicId}/`));
    assert.ok(reserved.previewPath?.endsWith(".webp"));

    const finalized = await serviceA.finalizeSchematicUpload(SCHEMATIC_A_ID);
    assert.equal(finalized.status, "pending_review");

    // Missing object in Storage blocks Stage 2 finalization
    const { deps: missingObjDeps } = buildMockSchematicDeps({
      currentUser: USER_A,
      schematicStatus: "pending_upload",
      objectExists: false,
    });
    await assert.rejects(
      () => createSchematicService(missingObjDeps).finalizeSchematicUpload(SCHEMATIC_A_ID),
      (err: unknown) =>
        err instanceof SchematicRepositoryError && err.code === "INVALID_FILE"
    );

    // User B blocked from touching User A's schematic
    const { deps: depsB } = buildMockSchematicDeps({ currentUser: USER_B });
    const serviceB = createSchematicService(depsB);

    await assert.rejects(
      () => serviceB.finalizeSchematicUpload(SCHEMATIC_A_ID),
      (err: unknown) => err instanceof AuthorizationError && err.status === 403
    );
    await assert.rejects(
      () =>
        serviceB.updateSchematicMetadata({
          schematicId: SCHEMATIC_A_ID,
          categoryId: CAT_ID,
          title: "Hijacked",
          description: "Attempting cross-user overwrite.",
          minecraftVersion: "1.21.4",
        }),
      (err: unknown) => err instanceof AuthorizationError && err.status === 403
    );
    await assert.rejects(
      () => serviceB.deleteSchematic(SCHEMATIC_A_ID),
      (err: unknown) => err instanceof AuthorizationError && err.status === 403
    );
    await assert.rejects(
      () =>
        serviceB.reserveSchematicVersion({
          schematicId: SCHEMATIC_A_ID,
          versionLabel: "2.0",
          fileName: "v2.schem",
          fileFormat: ".schem",
          fileSize: 2048,
        }),
      (err: unknown) => err instanceof AuthorizationError && err.status === 403
    );

    assert.equal(await serviceA.deleteSchematic(SCHEMATIC_A_ID), true);
    assert.deepEqual(deletedIds, [SCHEMATIC_A_ID]);
  });

  it("blocks members from moderating, blocks moderators from approving their own submission, and reserves owner override", async () => {
    const { deps: memberDeps } = buildMockSchematicDeps({ currentUser: USER_A });
    const memberService = createSchematicService(memberDeps);

    await assert.rejects(
      () => memberService.moderateSchematic({ schematicId: SCHEMATIC_A_ID, action: "approve" }),
      (err: unknown) => err instanceof AuthorizationError && err.status === 403
    );

    // Moderator who is ALSO the author (simulated with USER_A having mod role) cannot approve own build
    const { deps: selfModDeps } = buildMockSchematicDeps({
      currentUser: USER_A,
      staffInfo: { isStaff: true, role: "moderator", highestRole: "moderator" },
      schematicStatus: "pending_review",
    });
    await assert.rejects(
      () =>
        createSchematicService(selfModDeps).moderateSchematic({
          schematicId: SCHEMATIC_A_ID,
          action: "approve",
        }),
      (err: unknown) => err instanceof AuthorizationError && err.status === 403
    );

    // Independent moderator CAN approve USER_A's submission, but CANNOT manage categories (admin+ required)
    const { deps: modDeps } = buildMockSchematicDeps({
      currentUser: MOD_USER,
      staffInfo: { isStaff: true, role: "moderator", highestRole: "moderator" },
      schematicStatus: "pending_review",
    });
    const modService = createSchematicService(modDeps);
    const approved = await modService.moderateSchematic({
      schematicId: SCHEMATIC_A_ID,
      action: "approve",
    });
    assert.equal(approved.status, "approved");

    await assert.rejects(
      () =>
        modService.manageSchematicCategory({
          categoryId: CAT_ID,
          name: "Farms",
          isActive: true,
        }),
      (err: unknown) => err instanceof AuthorizationError && err.status === 403
    );

    // Owner holds top administrative privileges
    const { deps: ownerDeps } = buildMockSchematicDeps({
      currentUser: OWNER_USER,
      staffInfo: { isStaff: true, role: "owner", highestRole: "owner" },
    });
    const cat = await createSchematicService(ownerDeps).manageSchematicCategory({
      categoryId: CAT_ID,
      name: "Farms & Redstone",
      isActive: true,
    });
    assert.equal(cat.name, "Farms & Redstone");
  });
});

describe("Download Authorization & Signed Preview Access", () => {
  it("blocks pending, rejected, and hidden files from download and never increments counter on failed signing", async () => {
    for (const status of ["draft", "pending_upload", "pending_review", "rejected", "hidden"]) {
      const { deps, getRecordedDownloads } = buildMockSchematicDeps({
        currentUser: USER_B,
        schematicStatus: status,
      });
      await assert.rejects(
        () => createSchematicService(deps).requestSchematicDownload(SCHEMATIC_A_ID),
        (err: unknown) => err instanceof AuthorizationError && err.status === 403
      );
      assert.equal(getRecordedDownloads(), 0);
    }

    const { deps: failSignDeps, getRecordedDownloads: getFailCount } =
      buildMockSchematicDeps({
        currentUser: USER_B,
        schematicStatus: "approved",
        signSucceeds: false,
      });
    await assert.rejects(
      () => createSchematicService(failSignDeps).requestSchematicDownload(SCHEMATIC_A_ID),
      (err: unknown) =>
        err instanceof SchematicRepositoryError && err.code === "NOT_FOUND"
    );
    assert.equal(getFailCount(), 0);

    const { deps: okDeps, getRecordedDownloads } = buildMockSchematicDeps({
      currentUser: USER_B,
      schematicStatus: "approved",
    });
    const res = await createSchematicService(okDeps).requestSchematicDownload(SCHEMATIC_A_ID);
    assert.match(res.signedUrl, /ttl=120/);
    assert.equal(res.downloadCount, 1);
    assert.equal(getRecordedDownloads(), 1);
  });

  it("withholds signed preview URLs for unpublished schematics from non-owners/non-staff", async () => {
    let signedTtlPassed = 0;
    const resolvePreview = createPreviewSignedUrlResolver({
      isConfigured: () => true,
      hasSecretKey: () => true,
      signWithAdmin: async (path, ttl) => {
        signedTtlPassed = ttl;
        return `https://example.supabase.co/storage/v1/object/sign/schematic_previews/${path}`;
      },
      signWithSession: async () => null,
    });

    const previewPath = `${USER_A.id}/${SCHEMATIC_A_ID}/eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee.png`;

    // Non-owner cannot see pending preview
    assert.equal(
      await resolvePreview({
        authorId: USER_A.id,
        previewPath,
        status: "pending_review",
        deletedAt: null,
        viewerUserId: USER_B.id,
        isStaff: false,
      }),
      null
    );

    // Owner and staff CAN see pending preview
    assert.ok(
      await resolvePreview({
        authorId: USER_A.id,
        previewPath,
        status: "pending_review",
        deletedAt: null,
        viewerUserId: USER_A.id,
        isStaff: false,
      })
    );
    assert.equal(signedTtlPassed, PREVIEW_SIGNED_URL_TTL_SECONDS);

    // Public visitor CAN see approved preview
    assert.ok(
      await resolvePreview({
        authorId: USER_A.id,
        previewPath,
        status: "approved",
        deletedAt: null,
        viewerUserId: null,
        isStaff: false,
      })
    );
  });
});

describe("Upstash Distributed Rate Limiter Interface", () => {
  it("reports enforced=false when unconfigured and enforces limits when Upstash REST responds", async () => {
    const fallback = await checkRateLimit("schematic:test", 5, 60, unconfiguredRateLimiter);
    assert.equal(fallback.allowed, true);
    assert.equal(fallback.enforced, false);

    let callNum = 0;
    const mockUpstash = createUpstashRestRateLimiter({
      url: "https://example.upstash.io",
      token: "test-token",
      fetchImpl: async () => {
        callNum += 1;
        return new Response(
          JSON.stringify([{ result: callNum }, { result: 1 }, { result: 45 }]),
          { status: 200 }
        );
      },
    });

    const first = await checkRateLimit("schematic:reserve:u1", 1, 60, mockUpstash);
    assert.equal(first.enforced, true);
    assert.equal(first.allowed, true);
    assert.equal(first.remaining, 0);

    const second = await checkRateLimit("schematic:reserve:u1", 1, 60, mockUpstash);
    assert.equal(second.enforced, true);
    assert.equal(second.allowed, false);

    // Network and Redis command errors must fail safely without throwing
    const netFail = await checkRateLimit(
      "schematic:netfail",
      1,
      60,
      createUpstashRestRateLimiter({
        url: "https://example.upstash.io",
        token: "test-token",
        fetchImpl: async () => {
          throw new Error("ECONNREFUSED");
        },
      })
    );
    assert.equal(netFail.allowed, true);
    assert.equal(netFail.enforced, false);

    const cmdFail = await checkRateLimit(
      "schematic:cmdfail",
      1,
      60,
      createUpstashRestRateLimiter({
        url: "https://example.upstash.io",
        token: "test-token",
        fetchImpl: async () =>
          new Response(JSON.stringify([{ error: "ERR command failure" }]), {
            status: 200,
          }),
      })
    );
    assert.equal(cmdFail.allowed, true);
    assert.equal(cmdFail.enforced, false);
  });
});

describe("Schematics SQL Migration & Storage Static Audit (004 + 005)", () => {
  it("keeps schematics and schematic_previews private, enforces reservation-backed Storage RLS, and avoids Appwrite", () => {
    const sql004 = readFileSync(
      resolve(
        process.cwd(),
        "supabase/migrations/20261216000004_schematics_system.sql"
      ),
      "utf8"
    );
    const sql005 = readFileSync(
      resolve(
        process.cwd(),
        "supabase/migrations/20261216000005_schematics_security_hardening.sql"
      ),
      "utf8"
    );
    const combinedSql = `${sql004}\n${sql005}`;

    const tables = [
      "schematic_categories",
      "schematics",
      "schematic_versions",
      "schematic_favorites",
      "schematic_downloads",
      "schematic_reports",
      "schematic_moderation_logs",
    ];

    for (const table of tables) {
      assert.match(
        sql004,
        new RegExp(`ALTER TABLE public\\.${table} ENABLE ROW LEVEL SECURITY;`, "i"),
        `RLS must be enabled on public.${table}`
      );
    }

    // Both schematic binary and preview buckets must stay private (public = FALSE)
    assert.doesNotMatch(combinedSql, /'schematics',\s*TRUE/i);
    assert.doesNotMatch(combinedSql, /'schematic_previews',\s*TRUE/i);
    assert.doesNotMatch(sql005, /'application\/zip'/i);
    assert.match(sql005, /REVOKE UPDATE \(preview_path\) ON TABLE public\.schematics/i);
    assert.match(sql005, /CREATE POLICY schematics_insert_reserved_own/i);
    assert.match(sql005, /AND s\.file_size = 0/i);
    assert.match(sql005, /CREATE POLICY schematic_previews_insert_own/i);
    assert.match(sql005, /CREATE POLICY schematic_previews_delete_own_or_staff/i);
    assert.match(sql004, /REVOKE ALL ON FUNCTION public\.moderate_schematic\(/i);
    assert.match(sql004, /REVOKE ALL ON FUNCTION public\.record_schematic_download\(/i);
    assert.equal(/\bTRUNCATE\b|\bDROP DATABASE\b|\bauth\.role\(\)/i.test(combinedSql), false);

    // Ensure no Appwrite imports or deps slipped into package.json
    const pkg = readFileSync(resolve(process.cwd(), "package.json"), "utf8");
    assert.equal(/appwrite/i.test(pkg), false);
  });
});
