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
  getCategoryBySlug as dalGetCategoryBySlug,
  listCategories as dalListCategories,
  manageCategoryRpc,
} from "@/server/dal/forum-categories";
import {
  getThreadAuthorAndStatus,
  getThreadBySlug as dalGetThreadBySlug,
  insertThreadRow,
  listRelatedThreads as dalListRelatedThreads,
  listThreads as dalListThreads,
  recordThreadViewRpc,
  softDeleteThreadRpc,
  updateThreadRow,
} from "@/server/dal/forum-threads";
import {
  getPostById,
  insertPostRow,
  listThreadPosts as dalListThreadPosts,
  softDeletePostRpc,
  updatePostRow,
} from "@/server/dal/forum-posts";
import {
  togglePostLikeRow,
  toggleThreadLikeRow,
} from "@/server/dal/forum-reactions";
import { toggleBookmarkRow } from "@/server/dal/forum-bookmarks";
import {
  insertReportRow,
  listReportsForStaffDal,
} from "@/server/dal/forum-reports";
import {
  listModerationLogsForStaffDal,
  moderatePostRpc,
  moderateThreadRpc,
  reviewReportRpc,
} from "@/server/dal/forum-moderation";
import { ForumRepositoryError } from "@/server/dal/forum-errors";
import { MAX_REPLY_DEPTH } from "@/features/forum/schemas/forum-schemas";
import type { AuthenticatedUser, StaffMembershipInfo, StaffRole } from "@/types/auth";
import type {
  ForumCategoryItem,
  ForumModerationLogItem,
  ForumPostItem,
  ForumPostModerationAction,
  ForumReportItem,
  ForumReportStatus,
  ForumSortOption,
  ForumThreadDetail,
  ForumThreadModerationAction,
  ForumThreadSummary,
  PaginatedThreadsResult,
} from "@/features/forum/types/forum";

export function buildThreadSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
  const suffix = randomUUID().slice(0, 6);
  const safeBase = base.length >= 3 ? base : "topic";
  return `${safeBase}-${suffix}`;
}

export interface ForumServiceDeps {
  getCurrentUser: () => Promise<AuthenticatedUser | null>;
  requireUser: () => Promise<AuthenticatedUser>;
  requireStaff: (
    minimumRole?: StaffRole
  ) => Promise<{ user: AuthenticatedUser; staff: StaffMembershipInfo }>;
  getStaffMembership: (userId?: string) => Promise<StaffMembershipInfo>;
  listCategories: typeof dalListCategories;
  getCategoryBySlug: typeof dalGetCategoryBySlug;
  manageCategoryRpc: typeof manageCategoryRpc;
  listThreads: typeof dalListThreads;
  getThreadBySlug: typeof dalGetThreadBySlug;
  getThreadAuthorAndStatus: typeof getThreadAuthorAndStatus;
  listRelatedThreads: typeof dalListRelatedThreads;
  insertThreadRow: typeof insertThreadRow;
  updateThreadRow: typeof updateThreadRow;
  softDeleteThreadRpc: typeof softDeleteThreadRpc;
  recordThreadViewRpc: typeof recordThreadViewRpc;
  listThreadPosts: typeof dalListThreadPosts;
  getPostById: typeof getPostById;
  insertPostRow: typeof insertPostRow;
  updatePostRow: typeof updatePostRow;
  softDeletePostRpc: typeof softDeletePostRpc;
  toggleThreadLikeRow: typeof toggleThreadLikeRow;
  togglePostLikeRow: typeof togglePostLikeRow;
  toggleBookmarkRow: typeof toggleBookmarkRow;
  insertReportRow: typeof insertReportRow;
  listReportsForStaffDal: typeof listReportsForStaffDal;
  moderateThreadRpc: typeof moderateThreadRpc;
  moderatePostRpc: typeof moderatePostRpc;
  reviewReportRpc: typeof reviewReportRpc;
  listModerationLogsForStaffDal: typeof listModerationLogsForStaffDal;
  rateLimiter?: RateLimiter;
}

export function createForumService(deps: ForumServiceDeps) {
  async function listCategories(options?: {
    includeInactive?: boolean;
  }): Promise<ForumCategoryItem[]> {
    return deps.listCategories(options);
  }

  async function getCategoryBySlug(
    slug: string
  ): Promise<ForumCategoryItem | null> {
    return deps.getCategoryBySlug(slug);
  }

  async function listThreads(params: {
    search?: string;
    categorySlug?: string;
    sort?: ForumSortOption;
    page?: number;
    pageSize?: number;
  }): Promise<PaginatedThreadsResult> {
    const user = await deps.getCurrentUser();
    if (params.search && params.search.trim().length > 0) {
      const rateKey = user
        ? `forum:search:user:${user.id}`
        : `forum:search:${await getAnonymousClientIdentifier()}`;
      const limit = user ? 30 : 15;
      const rate = await checkRateLimit(rateKey, limit, 60, {
        limiter: deps.rateLimiter,
        failurePolicy: RATE_LIMIT_FAILURE_POLICIES.forumSearch,
      });
      if (!rate.allowed) {
        throw new ForumRepositoryError(
          "Too many search requests. Please pause briefly.",
          "FORBIDDEN"
        );
      }
    }

    let categoryId: string | undefined;
    if (params.categorySlug && params.categorySlug !== "all") {
      const category = await deps.getCategoryBySlug(params.categorySlug);
      if (!category) {
        return {
          items: [],
          totalCount: 0,
          page: 1,
          pageSize: params.pageSize ?? 8,
          totalPages: 1,
        };
      }
      categoryId = category.id;
    }

    const staff = user ? await deps.getStaffMembership(user.id) : null;

    return deps.listThreads({
      search: params.search,
      categoryId,
      sort: params.sort,
      page: params.page,
      pageSize: params.pageSize,
      includeModerated: Boolean(staff?.isStaff),
      viewerUserId: user?.id ?? null,
    });
  }

  async function getThreadBySlug(
    slug: string
  ): Promise<ForumThreadDetail | null> {
    const user = await deps.getCurrentUser();
    return deps.getThreadBySlug(slug, user?.id ?? null);
  }

  async function listRelatedThreads(
    excludeThreadId: string,
    limit = 4
  ): Promise<ForumThreadSummary[]> {
    return deps.listRelatedThreads(excludeThreadId, limit);
  }

  async function createThread(input: {
    title: string;
    categoryId: string;
    content: string;
  }): Promise<{ id: string; slug: string }> {
    const user = await deps.requireUser();
    const rate = await checkRateLimit(`forum:thread:${user.id}`, 5, 300, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.forumThreadCreate,
    });
    if (!rate.allowed) {
      throw new ForumRepositoryError(
        rate.failureReason
          ? "Discussion protection service is temporarily unavailable. Try again shortly."
          : "Thread creation limit reached. Try again later.",
        "FORBIDDEN"
      );
    }

    const slug = buildThreadSlug(input.title);
    return deps.insertThreadRow({
      categoryId: input.categoryId,
      authorId: user.id,
      title: input.title.trim(),
      slug,
      content: input.content.trim(),
    });
  }

  async function updateThread(input: {
    threadId: string;
    categoryId: string;
    title: string;
    content: string;
  }): Promise<{ id: string; slug: string }> {
    const user = await deps.requireUser();
    const existing = await deps.getThreadAuthorAndStatus(input.threadId);
    if (!existing || existing.deletedAt || existing.status !== "published") {
      throw new AuthorizationError("Discussion not found.", 404);
    }
    if (existing.authorId !== user.id) {
      throw new AuthorizationError(
        "You can only edit discussions you created.",
        403
      );
    }
    if (existing.isLocked) {
      throw new ForumRepositoryError(
        "Locked discussions cannot be edited by the author.",
        "LOCKED"
      );
    }

    return deps.updateThreadRow({
      threadId: input.threadId,
      categoryId: input.categoryId,
      title: input.title.trim(),
      content: input.content.trim(),
    });
  }

  async function deleteThread(threadId: string): Promise<boolean> {
    const user = await deps.requireUser();
    const existing = await deps.getThreadAuthorAndStatus(threadId);
    if (!existing || existing.deletedAt) {
      throw new AuthorizationError("Discussion not found.", 404);
    }
    if (existing.authorId !== user.id) {
      throw new AuthorizationError(
        "You can only delete discussions you created.",
        403
      );
    }

    return deps.softDeleteThreadRpc(threadId);
  }

  async function incrementThreadView(threadId: string): Promise<number | null> {
    return deps.recordThreadViewRpc(threadId);
  }

  async function listThreadPosts(threadId: string): Promise<ForumPostItem[]> {
    const user = await deps.getCurrentUser();
    const staff = user ? await deps.getStaffMembership(user.id) : null;
    return deps.listThreadPosts(threadId, {
      viewerUserId: user?.id ?? null,
      includeModerated: Boolean(staff?.isStaff),
    });
  }

  async function createPost(input: {
    threadId: string;
    parentId?: string | null;
    content: string;
  }): Promise<{ id: string }> {
    const user = await deps.requireUser();
    const rate = await checkRateLimit(`forum:post:${user.id}`, 20, 300, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.forumPostCreate,
    });
    if (!rate.allowed) {
      throw new ForumRepositoryError(
        rate.failureReason
          ? "Reply protection service is temporarily unavailable. Try again shortly."
          : "Reply rate limit reached. Try again later.",
        "FORBIDDEN"
      );
    }

    const thread = await deps.getThreadAuthorAndStatus(input.threadId);
    if (!thread || thread.deletedAt || thread.status !== "published") {
      throw new AuthorizationError("Discussion is unavailable.", 404);
    }
    if (thread.isLocked) {
      throw new ForumRepositoryError(
        "This discussion is locked and no longer accepts replies.",
        "LOCKED"
      );
    }

    if (input.parentId) {
      const parent = await deps.getPostById(input.parentId);
      if (
        !parent ||
        parent.threadId !== input.threadId ||
        parent.deletedAt ||
        parent.status !== "published"
      ) {
        throw new ForumRepositoryError("Parent reply was not found.", "NOT_FOUND");
      }
      if (parent.depth >= MAX_REPLY_DEPTH) {
        throw new ForumRepositoryError(
          `Replies are limited to a nesting depth of ${MAX_REPLY_DEPTH}.`,
          "DEPTH_EXCEEDED"
        );
      }
    }

    return deps.insertPostRow({
      threadId: input.threadId,
      authorId: user.id,
      parentId: input.parentId ?? null,
      content: input.content.trim(),
    });
  }

  async function updatePost(input: {
    postId: string;
    content: string;
  }): Promise<{ id: string; threadId: string }> {
    const user = await deps.requireUser();
    const existing = await deps.getPostById(input.postId);
    if (!existing || existing.deletedAt || existing.status !== "published") {
      throw new AuthorizationError("Reply not found.", 404);
    }
    if (existing.authorId !== user.id) {
      throw new AuthorizationError("You can only edit your own replies.", 403);
    }

    const thread = await deps.getThreadAuthorAndStatus(existing.threadId);
    if (!thread || thread.deletedAt || thread.status !== "published") {
      throw new AuthorizationError("Discussion not found.", 404);
    }
    if (thread.isLocked) {
      throw new ForumRepositoryError(
        "Replies cannot be edited in a locked discussion.",
        "LOCKED"
      );
    }

    return deps.updatePostRow({
      postId: input.postId,
      content: input.content.trim(),
    });
  }

  async function deletePost(postId: string): Promise<boolean> {
    const user = await deps.requireUser();
    const existing = await deps.getPostById(postId);
    if (!existing || existing.deletedAt) {
      throw new AuthorizationError("Reply not found.", 404);
    }
    if (existing.authorId !== user.id) {
      throw new AuthorizationError(
        "You can only delete your own replies.",
        403
      );
    }

    return deps.softDeletePostRpc(postId);
  }

  async function toggleThreadLike(
    threadId: string
  ): Promise<{ liked: boolean }> {
    const user = await deps.requireUser();
    const rate = await checkRateLimit(`forum:react:${user.id}`, 60, 60, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.forumReaction,
    });
    if (!rate.allowed) {
      throw new ForumRepositoryError(
        "Reaction rate limit reached.",
        "FORBIDDEN"
      );
    }
    return deps.toggleThreadLikeRow(threadId, user.id);
  }

  async function togglePostLike(postId: string): Promise<{ liked: boolean }> {
    const user = await deps.requireUser();
    const rate = await checkRateLimit(`forum:react:${user.id}`, 60, 60, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.forumReaction,
    });
    if (!rate.allowed) {
      throw new ForumRepositoryError(
        "Reaction rate limit reached.",
        "FORBIDDEN"
      );
    }
    return deps.togglePostLikeRow(postId, user.id);
  }

  async function toggleBookmark(
    threadId: string
  ): Promise<{ bookmarked: boolean }> {
    const user = await deps.requireUser();
    return deps.toggleBookmarkRow(threadId, user.id);
  }

  async function createReport(input: {
    threadId?: string | null;
    postId?: string | null;
    reason: string;
    description?: string | null;
  }): Promise<{ id: string }> {
    const user = await deps.requireUser();
    const rate = await checkRateLimit(`forum:report:${user.id}`, 10, 300, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.forumReport,
    });
    if (!rate.allowed) {
      throw new ForumRepositoryError(
        rate.failureReason
          ? "Report submission protection is temporarily unavailable. Try again shortly."
          : "Report limit reached. Please wait before submitting another report.",
        "FORBIDDEN"
      );
    }
    return deps.insertReportRow({
      reporterId: user.id,
      threadId: input.threadId ?? null,
      postId: input.postId ?? null,
      reason: input.reason.trim(),
      description: input.description?.trim() || null,
    });
  }

  async function listReportsForStaff(options?: {
    statusFilter?: ForumReportStatus | "all";
  }): Promise<ForumReportItem[]> {
    await deps.requireStaff("moderator");
    return deps.listReportsForStaffDal(options);
  }

  async function listModerationLogsForStaff(): Promise<
    ForumModerationLogItem[]
  > {
    await deps.requireStaff("moderator");
    return deps.listModerationLogsForStaffDal();
  }

  async function moderateThread(input: {
    threadId: string;
    action: ForumThreadModerationAction;
    reason?: string | null;
  }) {
    const { user } = await deps.requireStaff("moderator");
    const rate = await checkRateLimit(`forum:mod:${user.id}`, 60, 60, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.forumModeration,
    });
    if (!rate.allowed) {
      throw new ForumRepositoryError(
        "Moderation rate limit or protection check failed. Retry shortly.",
        "FORBIDDEN"
      );
    }
    return deps.moderateThreadRpc(input);
  }

  async function moderatePost(input: {
    postId: string;
    action: ForumPostModerationAction;
    reason?: string | null;
  }) {
    const { user } = await deps.requireStaff("moderator");
    const rate = await checkRateLimit(`forum:mod:${user.id}`, 60, 60, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.forumModeration,
    });
    if (!rate.allowed) {
      throw new ForumRepositoryError(
        "Moderation rate limit or protection check failed. Retry shortly.",
        "FORBIDDEN"
      );
    }
    return deps.moderatePostRpc(input);
  }

  async function reviewReport(input: {
    reportId: string;
    status: Exclude<ForumReportStatus, "pending">;
    reason?: string | null;
  }) {
    const { user } = await deps.requireStaff("moderator");
    const rate = await checkRateLimit(`forum:mod:${user.id}`, 60, 60, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.forumModeration,
    });
    if (!rate.allowed) {
      throw new ForumRepositoryError(
        "Moderation rate limit or protection check failed. Retry shortly.",
        "FORBIDDEN"
      );
    }
    return deps.reviewReportRpc(input);
  }

  async function manageCategory(input: {
    categoryId: string;
    name: string;
    description?: string | null;
    isActive: boolean;
  }) {
    const { user } = await deps.requireStaff("admin");
    const rate = await checkRateLimit(`forum:mod:${user.id}`, 60, 60, {
      limiter: deps.rateLimiter,
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.forumModeration,
    });
    if (!rate.allowed) {
      throw new ForumRepositoryError(
        "Moderation rate limit or protection check failed. Retry shortly.",
        "FORBIDDEN"
      );
    }
    return deps.manageCategoryRpc(input);
  }

  return {
    listCategories,
    getCategoryBySlug,
    listThreads,
    getThreadBySlug,
    listRelatedThreads,
    createThread,
    updateThread,
    deleteThread,
    incrementThreadView,
    listThreadPosts,
    createPost,
    updatePost,
    deletePost,
    toggleThreadLike,
    togglePostLike,
    toggleBookmark,
    createReport,
    listReportsForStaff,
    listModerationLogsForStaff,
    moderateThread,
    moderatePost,
    reviewReport,
    manageCategory,
  };
}

const defaultForumService = createForumService({
  getCurrentUser,
  requireUser,
  requireStaff,
  getStaffMembership,
  listCategories: dalListCategories,
  getCategoryBySlug: dalGetCategoryBySlug,
  manageCategoryRpc,
  listThreads: dalListThreads,
  getThreadBySlug: dalGetThreadBySlug,
  getThreadAuthorAndStatus,
  listRelatedThreads: dalListRelatedThreads,
  insertThreadRow,
  updateThreadRow,
  softDeleteThreadRpc,
  recordThreadViewRpc,
  listThreadPosts: dalListThreadPosts,
  getPostById,
  insertPostRow,
  updatePostRow,
  softDeletePostRpc,
  toggleThreadLikeRow,
  togglePostLikeRow,
  toggleBookmarkRow,
  insertReportRow,
  listReportsForStaffDal,
  moderateThreadRpc,
  moderatePostRpc,
  reviewReportRpc,
  listModerationLogsForStaffDal,
});

export const listCategories = defaultForumService.listCategories;
export const getCategoryBySlug = defaultForumService.getCategoryBySlug;
export const listThreads = defaultForumService.listThreads;
export const getThreadBySlug = defaultForumService.getThreadBySlug;
export const listRelatedThreads = defaultForumService.listRelatedThreads;
export const createThread = defaultForumService.createThread;
export const updateThread = defaultForumService.updateThread;
export const deleteThread = defaultForumService.deleteThread;
export const incrementThreadView = defaultForumService.incrementThreadView;
export const listThreadPosts = defaultForumService.listThreadPosts;
export const createPost = defaultForumService.createPost;
export const updatePost = defaultForumService.updatePost;
export const deletePost = defaultForumService.deletePost;
export const toggleThreadLike = defaultForumService.toggleThreadLike;
export const togglePostLike = defaultForumService.togglePostLike;
export const toggleBookmark = defaultForumService.toggleBookmark;
export const createReport = defaultForumService.createReport;
export const listReportsForStaff = defaultForumService.listReportsForStaff;
export const listModerationLogsForStaff =
  defaultForumService.listModerationLogsForStaff;
export const moderateThread = defaultForumService.moderateThread;
export const moderatePost = defaultForumService.moderatePost;
export const reviewReport = defaultForumService.reviewReport;
export const manageCategory = defaultForumService.manageCategory;
