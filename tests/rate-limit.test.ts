import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  checkRateLimit,
  createUnconfiguredRateLimiter,
  createUpstashRestRateLimiter,
  RATE_LIMIT_FAILURE_POLICIES,
  resolveAnonymousClientIdentifier,
} from "../src/lib/security/rate-limit";
import {
  createForumService,
  type ForumServiceDeps,
} from "../src/features/forum/services/forum-service";
import {
  createSchematicService,
  type SchematicServiceDeps,
} from "../src/features/schematics/services/schematic-service";
import { AuthorizationError } from "../src/lib/security/authorization";
import { ForumRepositoryError } from "../src/server/dal/forum-errors";
import { SchematicRepositoryError } from "../src/server/dal/schematic-errors";
import type { AuthenticatedUser, StaffMembershipInfo } from "../src/types/auth";

const NOW_ISO = "2026-12-17T00:00:00.000Z";
const TEST_USER: AuthenticatedUser = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "builder@example.com",
  name: "Builder",
  emailVerified: true,
  createdAt: NOW_ISO,
};
const MOD_STAFF: StaffMembershipInfo = {
  isStaff: true,
  role: "moderator",
  highestRole: "moderator",
};
const CAT_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const THREAD_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const SCHEMATIC_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const FILE_PATH = `${TEST_USER.id}/${SCHEMATIC_ID}/dddddddd-dddd-4ddd-8ddd-dddddddddddd.litematic`;

function buildServiceDepsWithLimiter(
  rateLimiter: ReturnType<typeof createUpstashRestRateLimiter>
): {
  forumDeps: ForumServiceDeps;
  schematicDeps: SchematicServiceDeps;
} {
  const forumDeps: ForumServiceDeps = {
    getCurrentUser: async () => TEST_USER,
    requireUser: async () => TEST_USER,
    requireStaff: async () => ({ user: TEST_USER, staff: MOD_STAFF }),
    getStaffMembership: async () => MOD_STAFF,
    listCategories: async () => [],
    getCategoryBySlug: async () => null,
    manageCategoryRpc: async () => ({
      id: CAT_ID,
      name: "General",
      slug: "general",
      description: null,
      icon: "message-square",
      displayOrder: 1,
      isActive: true,
    }),
    listThreads: async () => ({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 8,
      totalPages: 1,
    }),
    getThreadBySlug: async () => null,
    getThreadAuthorAndStatus: async () => ({
      id: THREAD_ID,
      slug: "test-thread",
      authorId: TEST_USER.id,
      status: "published",
      isLocked: false,
      deletedAt: null,
    }),
    listRelatedThreads: async () => [],
    insertThreadRow: async (input) => ({ id: THREAD_ID, slug: input.slug }),
    updateThreadRow: async () => ({ id: THREAD_ID, slug: "test-thread" }),
    softDeleteThreadRpc: async () => true,
    recordThreadViewRpc: async () => 1,
    listThreadPosts: async () => [],
    getPostById: async () => null,
    insertPostRow: async () => ({ id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee" }),
    updatePostRow: async () => ({
      id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
      threadId: THREAD_ID,
    }),
    softDeletePostRpc: async () => true,
    toggleThreadLikeRow: async () => ({ liked: true }),
    togglePostLikeRow: async () => ({ liked: true }),
    toggleBookmarkRow: async () => ({ bookmarked: true }),
    insertReportRow: async () => ({ id: "ffffffff-ffff-4fff-8fff-ffffffffffff" }),
    listReportsForStaffDal: async () => [],
    moderateThreadRpc: async () => ({
      id: THREAD_ID,
      category_id: CAT_ID,
      author_id: TEST_USER.id,
      title: "Sample",
      slug: "sample",
      content: "Body",
      status: "hidden",
      is_pinned: false,
      is_locked: false,
      view_count: 1,
      reply_count: 0,
      reaction_count: 0,
      last_activity_at: NOW_ISO,
      search_tsv: null,
      created_at: NOW_ISO,
      updated_at: NOW_ISO,
      deleted_at: null,
    }),
    moderatePostRpc: async () => ({
      id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
      thread_id: THREAD_ID,
      author_id: TEST_USER.id,
      parent_id: null,
      depth: 0,
      content: "Reply",
      status: "hidden",
      reaction_count: 0,
      created_at: NOW_ISO,
      updated_at: NOW_ISO,
      deleted_at: null,
    }),
    reviewReportRpc: async () => ({
      id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
      reporter_id: TEST_USER.id,
      thread_id: THREAD_ID,
      post_id: null,
      reason: "Spam",
      description: null,
      status: "reviewed",
      reviewed_by: TEST_USER.id,
      reviewed_at: NOW_ISO,
      created_at: NOW_ISO,
    }),
    listModerationLogsForStaffDal: async () => [],
    rateLimiter,
  };

  const schematicDeps: SchematicServiceDeps = {
    getCurrentUser: async () => TEST_USER,
    requireUser: async () => TEST_USER,
    requireStaff: async () => ({ user: TEST_USER, staff: MOD_STAFF }),
    getStaffMembership: async () => MOD_STAFF,
    listSchematicCategoriesDal: async () => [],
    getSchematicCategoryBySlugDal: async () => null,
    manageSchematicCategoryRpc: async () => ({
      id: CAT_ID,
      name: "Farms",
      slug: "farms",
      description: null,
      icon: "wheat",
      displayOrder: 1,
      isActive: true,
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
    getSchematicOwnershipDal: async () => ({
      id: SCHEMATIC_ID,
      slug: "sample-farm",
      authorId: "22222222-2222-4222-8222-222222222222",
      status: "pending_upload",
      filePath: FILE_PATH,
      fileFormat: ".litematic",
      previewPath: null,
      deletedAt: null,
    }),
    listRelatedSchematicsDal: async () => [],
    insertSchematicReservationDal: async (input) => ({
      id: input.id,
      slug: input.slug,
    }),
    finalizeSchematicUploadRpc: async () => ({
      id: SCHEMATIC_ID,
      author_id: TEST_USER.id,
      category_id: CAT_ID,
      title: "Farm",
      slug: "farm-abc123",
      description: "Clean test farm description.",
      minecraft_version: "1.21.4",
      file_format: ".litematic",
      file_path: FILE_PATH,
      preview_path: null,
      file_size: 4096,
      width: 16,
      height: 16,
      length: 16,
      block_count: 500,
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
    updateOwnSchematicSubmissionRpc: async () => {
      throw new AuthorizationError("Unused", 403);
    },
    softDeleteSchematicRpc: async () => true,
    listMemberUploadsDal: async () => [],
    getSchematicVersionByIdDal: async () => null,
    insertVersionReservationDal: async (input) => ({ id: input.id }),
    finalizeSchematicVersionRpc: async () => {
      throw new Error("Unused");
    },
    verifyUploadedStorageObject: async () => ({
      exists: true,
      size: 4096,
      mimeType: "application/octet-stream",
    }),
    createSignedSchematicDownloadUrl: async () => "https://example.supabase.co/signed",
    createStaffInspectionUrl: async () => "https://example.supabase.co/inspect",
    recordSchematicDownloadRpc: async () => 1,
    toggleSchematicFavoriteDal: async () => ({ favorited: true }),
    listMemberFavoritesDal: async () => [],
    insertSchematicReportDal: async () => ({
      id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
    }),
    listSchematicReportsForStaffDal: async () => [],
    listSchematicsForModerationDal: async () => [],
    listPendingVersionsForStaffDal: async () => [],
    moderateSchematicRpc: async () => ({
      id: SCHEMATIC_ID,
      author_id: "22222222-2222-4222-8222-222222222222",
      category_id: CAT_ID,
      title: "Farm",
      slug: "farm-abc123",
      description: "Clean test farm description.",
      minecraft_version: "1.21.4",
      file_format: ".litematic",
      file_path: FILE_PATH,
      preview_path: null,
      file_size: 4096,
      width: 16,
      height: 16,
      length: 16,
      block_count: 500,
      status: "approved",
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
    moderateSchematicVersionRpc: async () => {
      throw new Error("Unused");
    },
    reviewSchematicReportRpc: async () => {
      throw new Error("Unused");
    },
    listSchematicModerationLogsDal: async () => [],
    rateLimiter,
  };

  return { forumDeps, schematicDeps };
}

describe("Upstash Failure Policies, Timeouts & Auth Errors", () => {
  it("handles Redis unavailable (network error) according to fail-closed vs fail-open policy without throwing", async () => {
    const downLimiter = createUpstashRestRateLimiter({
      url: "https://redis.invalid",
      token: "test-token",
      fetchImpl: async () => {
        throw new Error("connect ECONNREFUSED 127.0.0.1:443");
      },
    });

    const closed = await checkRateLimit("login:email:a@b.com", 15, 300, {
      limiter: downLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.authLogin,
    });
    assert.equal(closed.allowed, false);
    assert.equal(closed.enforced, false);
    assert.equal(closed.failureReason, "redis_network_error");

    const open = await checkRateLimit("forum:search:anon", 15, 60, {
      limiter: downLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.forumSearch,
    });
    assert.equal(open.allowed, true);
    assert.equal(open.enforced, false);
    assert.equal(open.failureReason, "redis_network_error");
  });

  it("handles Redis authentication failure (401/403) strictly by failurePolicy", async () => {
    const authFailLimiter = createUpstashRestRateLimiter({
      url: "https://redis.invalid",
      token: "wrong-token",
      fetchImpl: async () => new Response("Unauthorized", { status: 401 }),
    });

    const closed = await checkRateLimit("auth:register:a@b.com", 10, 300, {
      limiter: authFailLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.authRegister,
    });
    assert.equal(closed.allowed, false);
    assert.equal(closed.failureReason, "redis_auth_error");

    const open = await checkRateLimit("schematic:search:anon", 15, 60, {
      limiter: authFailLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.schematicSearch,
    });
    assert.equal(open.allowed, true);
    assert.equal(open.failureReason, "redis_auth_error");
  });

  it("handles Redis timeout (TimeoutError / AbortError) without unhandled exceptions", async () => {
    const timeoutLimiter = createUpstashRestRateLimiter({
      url: "https://redis.invalid",
      token: "test-token",
      timeoutMs: 10,
      fetchImpl: async () => {
        const err = new Error("The operation was aborted due to timeout");
        err.name = "TimeoutError";
        throw err;
      },
    });

    const closed = await checkRateLimit("schematic:reserve:u1", 8, 600, {
      limiter: timeoutLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.schematicReserve,
    });
    assert.equal(closed.allowed, false);
    assert.equal(closed.enforced, false);
    assert.equal(closed.failureReason, "redis_timeout");

    const open = await checkRateLimit("forum:react:u1", 60, 60, {
      limiter: timeoutLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.forumReaction,
    });
    assert.equal(open.allowed, true);
    assert.equal(open.enforced, false);
    assert.equal(open.failureReason, "redis_timeout");
  });

  it("fails closed when unconfigured in production mode (failClosedWhenUnconfigured)", async () => {
    const prodUnconfigured = createUnconfiguredRateLimiter({
      failClosedWhenUnconfigured: true,
    });

    const sensitive = await checkRateLimit("login:email:u@example.com", 15, 300, {
      limiter: prodUnconfigured,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.authLogin,
    });
    assert.equal(sensitive.allowed, false);
    assert.equal(sensitive.failureReason, "unconfigured");

    const publicRead = await checkRateLimit("forum:search:fp:abc", 15, 60, {
      limiter: prodUnconfigured,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.forumSearch,
    });
    assert.equal(publicRead.allowed, true);
    assert.equal(publicRead.failureReason, "unconfigured");
  });
});

describe("Anonymous IP Identification & Proxy Spoofing Resistance", () => {
  it("ignores arbitrary client-supplied x-forwarded-for headers when proxy forwarding is untrusted", () => {
    const spoof1 = new Headers({
      "x-forwarded-for": "1.2.3.4",
      "user-agent": "CustomAgent/1.0",
      "accept-language": "en-US",
    });
    const spoof2 = new Headers({
      "x-forwarded-for": "9.9.9.9",
      "user-agent": "CustomAgent/1.0",
      "accept-language": "en-US",
    });

    const id1 = resolveAnonymousClientIdentifier(spoof1, {
      trustProxyForwarding: false,
    });
    const id2 = resolveAnonymousClientIdentifier(spoof2, {
      trustProxyForwarding: false,
    });

    // Attacker rotating X-Forwarded-For receives the exact same fingerprint bucket
    assert.equal(id1, id2);
    assert.match(id1, /^fp:[a-f0-9]{16}$/);
  });

  it("prefers x-vercel-forwarded-for over spoofed x-forwarded-for and uses rightmost trusted proxy hop", () => {
    const vercelHeaders = new Headers({
      "x-vercel-forwarded-for": "203.0.113.50",
      "x-forwarded-for": "1.1.1.1, 203.0.113.50",
      "user-agent": "Mozilla/5.0",
    });
    const spoofedAttempt = new Headers({
      "x-vercel-forwarded-for": "203.0.113.50",
      "x-forwarded-for": "8.8.8.8",
      "user-agent": "Mozilla/5.0",
    });

    const a = resolveAnonymousClientIdentifier(vercelHeaders, {
      trustProxyForwarding: true,
    });
    const b = resolveAnonymousClientIdentifier(spoofedAttempt, {
      trustProxyForwarding: true,
    });
    assert.equal(a, b);
    assert.match(a, /^ip:[a-f0-9]{16}$/);

    // Rightmost XFF hop defeats client-prepended spoof IP when trusted proxy forwarding is enabled
    const xffLeft = resolveAnonymousClientIdentifier(
      new Headers({ "x-forwarded-for": "10.0.0.1, 198.51.100.7" }),
      { trustProxyForwarding: true }
    );
    const xffSpoofPrepended = resolveAnonymousClientIdentifier(
      new Headers({ "x-forwarded-for": "5.5.5.5, 6.6.6.6, 198.51.100.7" }),
      { trustProxyForwarding: true }
    );
    assert.equal(xffLeft, xffSpoofPrepended);
  });

  it("separates missing-IP visitors instead of trapping all unidentified users in one shared bucket", () => {
    const visitorChrome = resolveAnonymousClientIdentifier(
      new Headers({ "user-agent": "Chrome/130", "accept-language": "en-US" }),
      { trustProxyForwarding: false }
    );
    const visitorFirefox = resolveAnonymousClientIdentifier(
      new Headers({ "user-agent": "Firefox/131", "accept-language": "id-ID" }),
      { trustProxyForwarding: false }
    );
    assert.notEqual(visitorChrome, visitorFirefox);

    // Headerless requests receive isolated ephemeral buckets rather than one shared global "anon" key
    const bare1 = resolveAnonymousClientIdentifier(new Headers(), {
      trustProxyForwarding: false,
    });
    const bare2 = resolveAnonymousClientIdentifier(new Headers(), {
      trustProxyForwarding: false,
    });
    assert.match(bare1, /^ephemeral:[a-f0-9]{12}$/);
    assert.notEqual(bare1, bare2);
  });
});

describe("Service Integration: Fail-Closed Sensitive vs Fail-Open Public Operations", () => {
  it("blocks sensitive schematic & forum mutations when Redis is down while keeping public search and reactions operational", async () => {
    const outageLimiter = createUpstashRestRateLimiter({
      url: "https://redis.invalid",
      token: "test-token",
      fetchImpl: async () => {
        throw new Error("Redis connection timeout");
      },
    });

    const { forumDeps, schematicDeps } = buildServiceDepsWithLimiter(outageLimiter);
    const forumService = createForumService(forumDeps);
    const schematicService = createSchematicService(schematicDeps);

    // Sensitive schematic operations MUST fail closed
    await assert.rejects(
      () =>
        schematicService.reserveSchematicUpload({
          title: "Iron Farm",
          categoryId: CAT_ID,
          minecraftVersion: "1.21.4",
          description: "Testing fail closed upload reservation behavior.",
          fileName: "farm.litematic",
          fileFormat: ".litematic",
          fileSize: 2048,
        }),
      (err: unknown) => err instanceof SchematicRepositoryError && err.code === "RATE_LIMITED"
    );

    await assert.rejects(
      () => schematicService.finalizeSchematicUpload(SCHEMATIC_ID),
      (err: unknown) => err instanceof SchematicRepositoryError && err.code === "RATE_LIMITED"
    );

    await assert.rejects(
      () =>
        schematicService.moderateSchematic({
          schematicId: SCHEMATIC_ID,
          action: "approve",
        }),
      (err: unknown) => err instanceof SchematicRepositoryError && err.code === "RATE_LIMITED"
    );

    await assert.rejects(
      () =>
        schematicService.reportSchematic({
          schematicId: SCHEMATIC_ID,
          reason: "Broken file",
        }),
      (err: unknown) => err instanceof SchematicRepositoryError && err.code === "RATE_LIMITED"
    );

    await assert.rejects(
      () => schematicService.requestSchematicDownload(SCHEMATIC_ID),
      (err: unknown) => err instanceof SchematicRepositoryError && err.code === "RATE_LIMITED"
    );

    // Sensitive forum operations MUST fail closed
    await assert.rejects(
      () =>
        forumService.createThread({
          title: "Valid Thread Title",
          categoryId: CAT_ID,
          content: "Body long enough for schema rules here.",
        }),
      (err: unknown) => err instanceof ForumRepositoryError && err.code === "FORBIDDEN"
    );

    await assert.rejects(
      () =>
        forumService.createPost({
          threadId: THREAD_ID,
          content: "Reply content",
        }),
      (err: unknown) => err instanceof ForumRepositoryError && err.code === "FORBIDDEN"
    );

    await assert.rejects(
      () =>
        forumService.createReport({
          threadId: THREAD_ID,
          reason: "Spam",
        }),
      (err: unknown) => err instanceof ForumRepositoryError && err.code === "FORBIDDEN"
    );

    // Public search & reactions fail open safely
    const forumSearchRes = await forumService.listThreads({ search: "iron farm" });
    assert.deepEqual(forumSearchRes.items, []);

    const schematicSearchRes = await schematicService.listSchematics({ search: "storage" });
    assert.deepEqual(schematicSearchRes.items, []);

    const likedRes = await forumService.toggleThreadLike(THREAD_ID);
    assert.equal(likedRes.liked, true);

    const favRes = await schematicService.toggleSchematicFavorite(SCHEMATIC_ID);
    assert.equal(favRes.favorited, true);
  });
});
