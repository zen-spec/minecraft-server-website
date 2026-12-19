import "server-only";
import { cache } from "react";
import { getCurrentUser, getStaffMembership } from "@/lib/security/authorization";
import {
  getThreadBySlug,
  incrementThreadView,
  listCategories,
  listModerationLogsForStaff,
  listRelatedThreads,
  listReportsForStaff,
  listThreadPosts,
  listThreads,
} from "@/features/forum/services/forum-service";
import type { ForumSortOption } from "@/features/forum/types/forum";

export async function loadForumIndexData(params: {
  search?: string;
  categorySlug?: string;
  sort?: ForumSortOption;
  page?: number;
}) {
  const [categories, threadsResult, currentUser] = await Promise.all([
    listCategories(),
    listThreads({
      search: params.search,
      categorySlug: params.categorySlug,
      sort: params.sort,
      page: params.page,
      pageSize: 8,
    }),
    getCurrentUser(),
  ]);

  const staff = currentUser ? await getStaffMembership(currentUser.id) : null;

  return {
    categories,
    threadsResult,
    isAuthenticated: Boolean(currentUser),
    isStaff: Boolean(staff?.isStaff),
  };
}

export async function loadForumCreateData() {
  const [categories, user] = await Promise.all([
    listCategories(),
    getCurrentUser(),
  ]);
  return { categories, user };
}

export const loadThreadDetailData = cache(async function loadThreadDetailData(
  slug: string
) {
  const thread = await getThreadBySlug(slug);
  if (!thread) {
    return null;
  }

  const [posts, related, categories, user, updatedViews] = await Promise.all([
    listThreadPosts(thread.id),
    listRelatedThreads(thread.id, 4),
    listCategories(),
    getCurrentUser(),
    incrementThreadView(thread.id),
  ]);

  const staff = user ? await getStaffMembership(user.id) : null;

  return {
    thread: {
      ...thread,
      viewCount: updatedViews ?? thread.viewCount,
    },
    posts,
    related,
    categories,
    currentUser: user,
    staffRole: staff?.highestRole ?? null,
  };
});

export async function loadForumModerationData() {
  const [user, categories] = await Promise.all([
    getCurrentUser(),
    listCategories({ includeInactive: true }),
  ]);

  if (!user) {
    return { authorized: false as const, staffRole: null };
  }

  const staff = await getStaffMembership(user.id);
  if (!staff.isStaff || !staff.highestRole) {
    return { authorized: false as const, staffRole: null };
  }

  const [reports, logs] = await Promise.all([
    listReportsForStaff({ statusFilter: "all" }),
    listModerationLogsForStaff(),
  ]);

  return {
    authorized: true as const,
    staffRole: staff.highestRole,
    categories,
    reports,
    logs,
  };
}
