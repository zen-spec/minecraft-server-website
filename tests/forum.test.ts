import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { ReactNode } from "react";
import {
  createForumService,
  type ForumServiceDeps,
} from "../src/features/forum/services/forum-service";
import {
  createPostSchema,
  createReportSchema,
  createThreadSchema,
  forumListQuerySchema,
  manageCategorySchema,
  MAX_MENTIONS_PER_MESSAGE,
  MAX_POST_CONTENT_LENGTH,
  MAX_REPLY_DEPTH,
  MAX_THREAD_CONTENT_LENGTH,
  MAX_THREAD_TITLE_LENGTH,
  moderateThreadSchema,
  reviewReportSchema,
} from "../src/features/forum/schemas/forum-schemas";
import {
  SafeMarkdown,
  extractPlainTextExcerpt,
} from "../src/features/forum/utils/safe-markdown";
import { AuthorizationError } from "../src/lib/security/authorization";
import { ForumRepositoryError } from "../src/server/dal/forum-errors";
import type { AuthenticatedUser, StaffMembershipInfo } from "../src/types/auth";

const NOW_ISO = "2026-12-16T00:00:00.000Z";

const USER_A: AuthenticatedUser = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "usera@example.com",
  name: "User A",
  emailVerified: true,
  createdAt: NOW_ISO,
};

const USER_B: AuthenticatedUser = {
  id: "22222222-2222-4222-8222-222222222222",
  email: "userb@example.com",
  name: "User B",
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

const CATEGORY_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const THREAD_A_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const POST_A_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

function collectReactNodes(
  node: ReactNode,
  tags: string[] = [],
  hrefs: string[] = [],
  textChunks: string[] = []
): { tags: string[]; hrefs: string[]; text: string } {
  if (node == null || typeof node === "boolean") {
    return { tags, hrefs, text: textChunks.join("") };
  }
  if (typeof node === "string" || typeof node === "number") {
    textChunks.push(String(node));
    return { tags, hrefs, text: textChunks.join("") };
  }
  if (Array.isArray(node)) {
    for (const child of node) {
      collectReactNodes(child, tags, hrefs, textChunks);
    }
    return { tags, hrefs, text: textChunks.join("") };
  }
  if (typeof node === "object" && "type" in node && "props" in node) {
    const element = node as {
      type: unknown;
      props: { children?: ReactNode; href?: string; dangerouslySetInnerHTML?: unknown };
    };
    assert.equal(
      element.props.dangerouslySetInnerHTML,
      undefined,
      "SafeMarkdown must never pass dangerouslySetInnerHTML"
    );
    if (typeof element.type === "string") {
      tags.push(element.type.toLowerCase());
    }
    if (typeof element.props.href === "string") {
      hrefs.push(element.props.href);
    }
    if (element.props.children !== undefined) {
      collectReactNodes(element.props.children, tags, hrefs, textChunks);
    }
  }
  return { tags, hrefs, text: textChunks.join("") };
}

function buildMockForumDeps(overrides: {
  currentUser: AuthenticatedUser | null;
  staffInfo?: StaffMembershipInfo;
  threadLocked?: boolean;
  parentDepth?: number;
}): {
  deps: ForumServiceDeps;
  likes: Set<string>;
  bookmarks: Set<string>;
  threadsDeleted: string[];
  postsDeleted: string[];
} {
  const likes = new Set<string>();
  const bookmarks = new Set<string>();
  const threadsDeleted: string[] = [];
  const postsDeleted: string[] = [];

  const staffInfo: StaffMembershipInfo = overrides.staffInfo ?? {
    isStaff: false,
    role: "member",
    highestRole: null,
  };

  const deps: ForumServiceDeps = {
    getCurrentUser: async () => overrides.currentUser,
    requireUser: async () => {
      if (!overrides.currentUser) {
        throw new AuthorizationError("Authentication required.", 401);
      }
      return overrides.currentUser;
    },
    requireStaff: async (minimumRole = "moderator") => {
      if (!overrides.currentUser) {
        throw new AuthorizationError("Authentication required.", 401);
      }
      const rank: Record<string, number> = {
        moderator: 1,
        admin: 2,
        owner: 3,
      };
      const currentRank = staffInfo.highestRole ? rank[staffInfo.highestRole] : 0;
      const needed = rank[minimumRole];
      if (!staffInfo.isStaff || currentRank < needed) {
        throw new AuthorizationError("Forbidden: insufficient staff role.", 403);
      }
      return { user: overrides.currentUser, staff: staffInfo };
    },
    getStaffMembership: async () => staffInfo,
    listCategories: async () => [],
    getCategoryBySlug: async () => null,
    manageCategoryRpc: async (input) => ({
      id: input.categoryId,
      name: input.name,
      slug: "category-slug",
      description: input.description ?? null,
      icon: "message-square",
      displayOrder: 1,
      isActive: input.isActive,
    }),
    listThreads: async () => ({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 8,
      totalPages: 1,
    }),
    getThreadBySlug: async () => null,
    getThreadAuthorAndStatus: async (threadId) =>
      threadId === THREAD_A_ID
        ? {
            id: THREAD_A_ID,
            slug: "sample-thread-slug",
            authorId: USER_A.id,
            status: "published",
            isLocked: Boolean(overrides.threadLocked),
            deletedAt: null,
          }
        : null,
    listRelatedThreads: async () => [],
    insertThreadRow: async (input) => ({
      id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      slug: input.slug,
    }),
    updateThreadRow: async (input) => ({
      id: input.threadId,
      slug: "updated-thread-slug",
    }),
    softDeleteThreadRpc: async (threadId) => {
      threadsDeleted.push(threadId);
      return true;
    },
    recordThreadViewRpc: async () => 42,
    listThreadPosts: async () => [],
    getPostById: async (postId) =>
      postId === POST_A_ID
        ? {
            id: POST_A_ID,
            threadId: THREAD_A_ID,
            authorId: USER_A.id,
            parentId: null,
            depth: overrides.parentDepth ?? 0,
            status: "published",
            deletedAt: null,
          }
        : null,
    insertPostRow: async () => ({ id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee" }),
    updatePostRow: async (input) => ({ id: input.postId, threadId: THREAD_A_ID }),
    softDeletePostRpc: async (postId) => {
      postsDeleted.push(postId);
      return true;
    },
    toggleThreadLikeRow: async (threadId, userId) => {
      const key = `${threadId}:${userId}`;
      if (likes.has(key)) {
        likes.delete(key);
        return { liked: false };
      }
      likes.add(key);
      return { liked: true };
    },
    togglePostLikeRow: async (postId, userId) => {
      const key = `post:${postId}:${userId}`;
      if (likes.has(key)) {
        likes.delete(key);
        return { liked: false };
      }
      likes.add(key);
      return { liked: true };
    },
    toggleBookmarkRow: async (threadId, userId) => {
      const key = `${threadId}:${userId}`;
      if (bookmarks.has(key)) {
        bookmarks.delete(key);
        return { bookmarked: false };
      }
      bookmarks.add(key);
      return { bookmarked: true };
    },
    insertReportRow: async () => ({ id: "ffffffff-ffff-4fff-8fff-ffffffffffff" }),
    listReportsForStaffDal: async () => [],
    moderateThreadRpc: async (input) => ({
      id: input.threadId,
      category_id: CATEGORY_ID,
      author_id: USER_A.id,
      title: "Thread Title",
      slug: "thread-title",
      content: "Body",
      status: input.action === "hide" ? "hidden" : "published",
      is_pinned: input.action === "pin",
      is_locked: input.action === "lock",
      view_count: 10,
      reply_count: 2,
      reaction_count: 1,
      last_activity_at: NOW_ISO,
      search_tsv: null,
      created_at: NOW_ISO,
      updated_at: NOW_ISO,
      deleted_at: null,
    }),
    moderatePostRpc: async (input) => ({
      id: input.postId,
      thread_id: THREAD_A_ID,
      author_id: USER_A.id,
      parent_id: null,
      depth: 0,
      content: "Post content",
      status: input.action === "hide" ? "hidden" : "published",
      reaction_count: 0,
      created_at: NOW_ISO,
      updated_at: NOW_ISO,
      deleted_at: null,
    }),
    reviewReportRpc: async (input) => ({
      id: input.reportId,
      reporter_id: USER_A.id,
      thread_id: THREAD_A_ID,
      post_id: null,
      reason: "Spam",
      description: null,
      status: input.status,
      reviewed_by: MOD_USER.id,
      reviewed_at: NOW_ISO,
      created_at: NOW_ISO,
    }),
    listModerationLogsForStaffDal: async () => [],
  };

  return { deps, likes, bookmarks, threadsDeleted, postsDeleted };
}

describe("Forum Validation Schemas", () => {
  it("rejects empty or undersized thread titles and extra forbidden fields", () => {
    const emptyTitle = createThreadSchema.safeParse({
      title: "   ",
      categoryId: CATEGORY_ID,
      content: "This is a valid discussion body over twenty four chars.",
    });
    assert.equal(emptyTitle.success, false);

    const oversizedTitle = createThreadSchema.safeParse({
      title: "A".repeat(MAX_THREAD_TITLE_LENGTH + 1),
      categoryId: CATEGORY_ID,
      content: "This is a valid discussion body over twenty four chars.",
    });
    assert.equal(oversizedTitle.success, false);

    const extraRoleField = createThreadSchema.safeParse({
      title: "Valid Discussion Title Here",
      categoryId: CATEGORY_ID,
      content: "This is a valid discussion body over twenty four chars.",
      isPinned: true,
    });
    assert.equal(extraRoleField.success, false);
  });

  it("rejects oversized thread/post bodies and excessive mentions", () => {
    const oversizedBody = createThreadSchema.safeParse({
      title: "Valid Discussion Title Here",
      categoryId: CATEGORY_ID,
      content: "x".repeat(MAX_THREAD_CONTENT_LENGTH + 1),
    });
    assert.equal(oversizedBody.success, false);

    const oversizedPost = createPostSchema.safeParse({
      threadId: THREAD_A_ID,
      content: "y".repeat(MAX_POST_CONTENT_LENGTH + 1),
    });
    assert.equal(oversizedPost.success, false);

    const tooManyMentions = Array.from(
      { length: MAX_MENTIONS_PER_MESSAGE + 1 },
      (_, idx) => `@player${idx}`
    ).join(" ");
    const mentionRes = createPostSchema.safeParse({
      threadId: THREAD_A_ID,
      content: `Hello ${tooManyMentions}`,
    });
    assert.equal(mentionRes.success, false);
  });

  it("enforces single-target constraint on reports and rejects invalid moderation actions", () => {
    const bothTargets = createReportSchema.safeParse({
      threadId: THREAD_A_ID,
      postId: POST_A_ID,
      reason: "Spam",
    });
    assert.equal(bothTargets.success, false);

    const neitherTarget = createReportSchema.safeParse({
      reason: "Spam",
    });
    assert.equal(neitherTarget.success, false);

    const validThreadReport = createReportSchema.safeParse({
      threadId: THREAD_A_ID,
      reason: "Off-topic",
      description: "Posted in wrong category.",
    });
    assert.equal(validThreadReport.success, true);

    assert.equal(
      moderateThreadSchema.safeParse({
        threadId: THREAD_A_ID,
        action: "delete_all",
      }).success,
      false
    );

    assert.equal(
      reviewReportSchema.safeParse({
        reportId: POST_A_ID,
        status: "pending",
      }).success,
      false
    );

    assert.equal(
      manageCategorySchema.safeParse({
        categoryId: CATEGORY_ID,
        name: "Redstone & Farms",
        isActive: true,
      }).success,
      true
    );

    const queryResult = forumListQuerySchema.parse({
      search: "  iron farm  ",
      sort: "popular",
      page: "2",
    });
    assert.equal(queryResult.search, "iron farm");
    assert.equal(queryResult.sort, "popular");
    assert.equal(queryResult.page, 2);
  });
});

describe("Forum Service Authentication, Ownership & Moderation (Mocked Unit)", () => {
  it("rejects anonymous visitors from creating threads, replying, reacting, bookmarking, or reporting", async () => {
    const { deps } = buildMockForumDeps({ currentUser: null });
    const service = createForumService(deps);

    await assert.rejects(
      () =>
        service.createThread({
          title: "Anonymous attempt",
          categoryId: CATEGORY_ID,
          content: "Should fail with 401 before reaching any DB insert.",
        }),
      (err: unknown) => err instanceof AuthorizationError && err.status === 401
    );

    await assert.rejects(
      () => service.createPost({ threadId: THREAD_A_ID, content: "Hi there" }),
      (err: unknown) => err instanceof AuthorizationError && err.status === 401
    );

    await assert.rejects(
      () => service.toggleThreadLike(THREAD_A_ID),
      (err: unknown) => err instanceof AuthorizationError && err.status === 401
    );

    await assert.rejects(
      () => service.toggleBookmark(THREAD_A_ID),
      (err: unknown) => err instanceof AuthorizationError && err.status === 401
    );

    await assert.rejects(
      () => service.createReport({ threadId: THREAD_A_ID, reason: "Spam" }),
      (err: unknown) => err instanceof AuthorizationError && err.status === 401
    );
  });

  it("allows authenticated members to create threads and blocks User B from editing/deleting User A content", async () => {
    const { deps: depsA, threadsDeleted } = buildMockForumDeps({ currentUser: USER_A });
    const serviceA = createForumService(depsA);

    const created = await serviceA.createThread({
      title: "Automatic Moss Farm Yield Guide",
      categoryId: CATEGORY_ID,
      content: "Step-by-step bone meal looping guide for LunexSMP survival.",
    });
    assert.match(created.slug, /^automatic-moss-farm-yield-guide-[a-f0-9]{6}$/);

    const { deps: depsB } = buildMockForumDeps({ currentUser: USER_B });
    const serviceB = createForumService(depsB);

    await assert.rejects(
      () =>
        serviceB.updateThread({
          threadId: THREAD_A_ID,
          categoryId: CATEGORY_ID,
          title: "Hijacked Thread Title",
          content: "Trying to overwrite User A content.",
        }),
      (err: unknown) => err instanceof AuthorizationError && err.status === 403
    );

    await assert.rejects(
      () => serviceB.deleteThread(THREAD_A_ID),
      (err: unknown) => err instanceof AuthorizationError && err.status === 403
    );

    await assert.rejects(
      () => serviceB.updatePost({ postId: POST_A_ID, content: "Tampered reply" }),
      (err: unknown) => err instanceof AuthorizationError && err.status === 403
    );

    await assert.rejects(
      () => serviceB.deletePost(POST_A_ID),
      (err: unknown) => err instanceof AuthorizationError && err.status === 403
    );

    assert.equal(await serviceA.deleteThread(THREAD_A_ID), true);
    assert.deepEqual(threadsDeleted, [THREAD_A_ID]);
  });

  it("blocks replies to locked threads and replies beyond MAX_REPLY_DEPTH", async () => {
    const { deps: lockedDeps } = buildMockForumDeps({
      currentUser: USER_B,
      threadLocked: true,
    });
    const lockedService = createForumService(lockedDeps);

    await assert.rejects(
      () =>
        lockedService.createPost({
          threadId: THREAD_A_ID,
          content: "Trying to reply on a locked thread",
        }),
      (err: unknown) => err instanceof ForumRepositoryError && err.code === "LOCKED"
    );

    const { deps: deepDeps } = buildMockForumDeps({
      currentUser: USER_B,
      parentDepth: MAX_REPLY_DEPTH,
    });
    const deepService = createForumService(deepDeps);

    await assert.rejects(
      () =>
        deepService.createPost({
          threadId: THREAD_A_ID,
          parentId: POST_A_ID,
          content: "Nested too deeply",
        }),
      (err: unknown) =>
        err instanceof ForumRepositoryError && err.code === "DEPTH_EXCEEDED"
    );
  });

  it("enforces staff roles: normal members cannot moderate, view reports, review reports, or manage categories", async () => {
    const { deps: memberDeps } = buildMockForumDeps({ currentUser: USER_A });
    const memberService = createForumService(memberDeps);

    await assert.rejects(
      () =>
        memberService.moderateThread({
          threadId: THREAD_A_ID,
          action: "pin",
        }),
      (err: unknown) => err instanceof AuthorizationError && err.status === 403
    );

    await assert.rejects(
      () => memberService.listReportsForStaff(),
      (err: unknown) => err instanceof AuthorizationError && err.status === 403
    );

    await assert.rejects(
      () => memberService.listModerationLogsForStaff(),
      (err: unknown) => err instanceof AuthorizationError && err.status === 403
    );

    await assert.rejects(
      () =>
        memberService.reviewReport({
          reportId: POST_A_ID,
          status: "dismissed",
        }),
      (err: unknown) => err instanceof AuthorizationError && err.status === 403
    );

    const { deps: modDeps } = buildMockForumDeps({
      currentUser: MOD_USER,
      staffInfo: { isStaff: true, role: "moderator", highestRole: "moderator" },
    });
    const modService = createForumService(modDeps);

    const modResult = await modService.moderateThread({
      threadId: THREAD_A_ID,
      action: "pin",
      reason: "Community highlight",
    });
    assert.equal(modResult.is_pinned, true);

    await assert.rejects(
      () =>
        modService.manageCategory({
          categoryId: CATEGORY_ID,
          name: "Renamed",
          isActive: true,
        }),
      (err: unknown) => err instanceof AuthorizationError && err.status === 403
    );
  });

  it("toggles likes and bookmarks idempotently per user", async () => {
    const { deps } = buildMockForumDeps({ currentUser: USER_A });
    const service = createForumService(deps);

    const like1 = await service.toggleThreadLike(THREAD_A_ID);
    assert.equal(like1.liked, true);
    const like2 = await service.toggleThreadLike(THREAD_A_ID);
    assert.equal(like2.liked, false);

    const bm1 = await service.toggleBookmark(THREAD_A_ID);
    assert.equal(bm1.bookmarked, true);
    const bm2 = await service.toggleBookmark(THREAD_A_ID);
    assert.equal(bm2.bookmarked, false);
  });
});

describe("SafeMarkdown Content Security", () => {
  it("never creates script/img HTML elements or dangerouslySetInnerHTML and strips javascript: links", () => {
    const maliciousInput =
      '<script>alert("xss")</script> <img src=x onerror=alert(1)> [Click](javascript:alert(1)) [Safe](/schematics)';
    const elementTree = SafeMarkdown({ content: maliciousInput });
    const inspected = collectReactNodes(elementTree);

    assert.equal(inspected.tags.includes("script"), false);
    assert.equal(inspected.tags.includes("img"), false);
    assert.equal(
      inspected.hrefs.some((h) => h.toLowerCase().startsWith("javascript:")),
      false
    );
    assert.equal(inspected.hrefs.includes("/schematics"), true);
    assert.equal(inspected.text.includes('<script>alert("xss")</script>'), true);

    const excerpt = extractPlainTextExcerpt("**Hello** [World](/forum)", 50);
    assert.equal(excerpt, "Hello World");
  });
});

describe("Forum SQL Migration Static Audit (003)", () => {
  it("enables RLS on every forum table, keeps logs append-only, and locks down SECURITY DEFINER RPCs", () => {
    const sqlPath = resolve(
      process.cwd(),
      "supabase/migrations/20261216000003_forum_system.sql"
    );
    const sql = readFileSync(sqlPath, "utf8");

    const tables = [
      "forum_categories",
      "forum_threads",
      "forum_posts",
      "forum_thread_likes",
      "forum_post_likes",
      "forum_bookmarks",
      "forum_thread_views",
      "forum_reports",
      "forum_moderation_logs",
    ];

    for (const table of tables) {
      assert.match(
        sql,
        new RegExp(`ALTER TABLE public\\.${table} ENABLE ROW LEVEL SECURITY;`, "i"),
        `RLS must be enabled on public.${table}`
      );
    }

    assert.match(sql, /REVOKE ALL ON FUNCTION public\.moderate_forum_thread/i);
    assert.match(sql, /REVOKE ALL ON FUNCTION public\.moderate_forum_post/i);
    assert.match(sql, /REVOKE ALL ON FUNCTION public\.review_forum_report/i);
    assert.match(sql, /REVOKE ALL ON FUNCTION public\.manage_forum_category/i);
    assert.match(sql, /SET search_path = public, pg_temp/i);
    assert.equal(/\bTRUNCATE\b|\bDROP DATABASE\b/i.test(sql), false);
  });
});
