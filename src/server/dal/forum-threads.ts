import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { resolveAuthorizedAvatarUrl } from "@/lib/supabase/storage";
import { translateForumDbError } from "@/server/dal/forum-errors";
import { mapCategoryRow } from "@/server/dal/forum-categories";
import { extractPlainTextExcerpt } from "@/features/forum/utils/safe-markdown";
import type { Database } from "@/types/database";
import type {
  ForumAuthorSummary,
  ForumContentStatus,
  ForumSortOption,
  ForumThreadDetail,
  ForumThreadSummary,
  PaginatedThreadsResult,
} from "@/features/forum/types/forum";

type CategoryRow = Database["public"]["Tables"]["forum_categories"]["Row"];

interface JoinedAuthorRow {
  id: string;
  username: string;
  display_name: string;
  minecraft_ign: string | null;
  avatar_path: string | null;
  is_public: boolean;
}

interface JoinedThreadRow {
  id: string;
  category_id: string;
  author_id: string;
  title: string;
  slug: string;
  content: string;
  status: string;
  is_pinned: boolean;
  is_locked: boolean;
  view_count: number;
  reply_count: number;
  reaction_count: number;
  last_activity_at: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  category: CategoryRow | null;
  author: JoinedAuthorRow | null;
}

const THREAD_SELECT =
  "id, category_id, author_id, title, slug, content, status, is_pinned, is_locked, view_count, reply_count, reaction_count, last_activity_at, created_at, updated_at, deleted_at, category:forum_categories!forum_threads_category_id_fkey(id, name, slug, description, icon, display_order, is_active, created_at, updated_at), author:profiles!forum_threads_author_id_fkey(id, username, display_name, minecraft_ign, avatar_path, is_public)" as const;

async function mapAuthor(
  authorId: string,
  author: JoinedAuthorRow | null,
  viewerUserId: string | null
): Promise<ForumAuthorSummary> {
  if (!author) {
    return {
      id: authorId,
      username: "member",
      displayName: "Community Member",
      minecraftIgn: null,
      avatarUrl: null,
    };
  }

  const avatarUrl = await resolveAuthorizedAvatarUrl(
    {
      id: author.id,
      avatarPath: author.avatar_path,
      isPublic: author.is_public,
    },
    viewerUserId
  );

  return {
    id: author.id,
    username: author.username,
    displayName: author.display_name,
    minecraftIgn: author.minecraft_ign,
    avatarUrl,
  };
}

function fallbackCategory(categoryId: string) {
  return {
    id: categoryId,
    name: "General Discussion",
    slug: "general-discussion",
    description: null,
    icon: null,
    displayOrder: 0,
    isActive: true,
  };
}

export async function listThreads(params: {
  search?: string;
  categoryId?: string;
  sort?: ForumSortOption;
  page?: number;
  pageSize?: number;
  includeModerated?: boolean;
  viewerUserId?: string | null;
}): Promise<PaginatedThreadsResult> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(25, Math.max(1, params.pageSize ?? 8));

  if (!isSupabaseConfigured()) {
    return { items: [], totalCount: 0, page, pageSize, totalPages: 1 };
  }

  const supabase = await createClient();
  let query = supabase
    .from("forum_threads")
    .select(THREAD_SELECT, { count: "exact" });

  if (!params.includeModerated) {
    query = query.eq("status", "published").is("deleted_at", null);
  }

  if (params.categoryId) {
    query = query.eq("category_id", params.categoryId);
  }

  const trimmedSearch = params.search?.trim() ?? "";
  if (trimmedSearch.length > 0) {
    const safePattern = trimmedSearch.replace(/[%_]/g, "");
    if (safePattern.length >= 2) {
      query = query.or(
        `title.ilike.%${safePattern}%,content.ilike.%${safePattern}%`
      );
    }
  }

  query = query.order("is_pinned", { ascending: false });
  if (params.sort === "popular") {
    query = query.order("reaction_count", { ascending: false });
  } else if (params.sort === "most-replied") {
    query = query.order("reply_count", { ascending: false });
  } else {
    query = query.order("last_activity_at", { ascending: false });
  }
  query = query.order("id", { ascending: false });

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data, error, count, status } = await query;
  if (error) {
    translateForumDbError(error, "listThreads", status);
  }

  const rows = (data ?? []) as unknown as JoinedThreadRow[];
  const items: ForumThreadSummary[] = await Promise.all(
    rows.map(async (row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      excerpt: extractPlainTextExcerpt(row.content),
      status: row.status as ForumContentStatus,
      isPinned: row.is_pinned,
      isLocked: row.is_locked,
      viewCount: Number(row.view_count ?? 0),
      replyCount: Number(row.reply_count ?? 0),
      reactionCount: Number(row.reaction_count ?? 0),
      lastActivityAt: row.last_activity_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      category: row.category
        ? mapCategoryRow(row.category)
        : fallbackCategory(row.category_id),
      author: await mapAuthor(
        row.author_id,
        row.author,
        params.viewerUserId ?? null
      ),
    }))
  );

  const totalCount = count ?? items.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return {
    items,
    totalCount,
    page: Math.min(page, totalPages),
    pageSize,
    totalPages,
  };
}

export async function getThreadBySlug(
  slug: string,
  viewerUserId: string | null = null
): Promise<ForumThreadDetail | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("forum_threads")
    .select(THREAD_SELECT)
    .eq("slug", slug.trim().toLowerCase())
    .maybeSingle();

  if (error) {
    translateForumDbError(error, "getThreadBySlug", status);
  }

  if (!data) {
    return null;
  }

  const row = data as unknown as JoinedThreadRow;
  let viewerHasLiked = false;
  let viewerHasBookmarked = false;

  if (viewerUserId) {
    const [likeRes, bookmarkRes, author] = await Promise.all([
      supabase
        .from("forum_thread_likes")
        .select("id")
        .eq("thread_id", row.id)
        .eq("user_id", viewerUserId)
        .maybeSingle(),
      supabase
        .from("forum_bookmarks")
        .select("id")
        .eq("thread_id", row.id)
        .eq("user_id", viewerUserId)
        .maybeSingle(),
      mapAuthor(row.author_id, row.author, viewerUserId),
    ]);
    viewerHasLiked = Boolean(likeRes.data);
    viewerHasBookmarked = Boolean(bookmarkRes.data);

    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      excerpt: extractPlainTextExcerpt(row.content),
      content: row.content,
      status: row.status as ForumContentStatus,
      isPinned: row.is_pinned,
      isLocked: row.is_locked,
      viewCount: Number(row.view_count ?? 0),
      replyCount: Number(row.reply_count ?? 0),
      reactionCount: Number(row.reaction_count ?? 0),
      lastActivityAt: row.last_activity_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      viewerHasLiked,
      viewerHasBookmarked,
      category: row.category
        ? mapCategoryRow(row.category)
        : fallbackCategory(row.category_id),
      author,
    };
  }

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: extractPlainTextExcerpt(row.content),
    content: row.content,
    status: row.status as ForumContentStatus,
    isPinned: row.is_pinned,
    isLocked: row.is_locked,
    viewCount: Number(row.view_count ?? 0),
    replyCount: Number(row.reply_count ?? 0),
    reactionCount: Number(row.reaction_count ?? 0),
    lastActivityAt: row.last_activity_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    viewerHasLiked,
    viewerHasBookmarked,
    category: row.category
      ? mapCategoryRow(row.category)
      : fallbackCategory(row.category_id),
    author: await mapAuthor(row.author_id, row.author, viewerUserId),
  };
}

export async function getThreadAuthorAndStatus(threadId: string): Promise<{
  id: string;
  slug: string;
  authorId: string;
  status: string;
  isLocked: boolean;
  deletedAt: string | null;
} | null> {
  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("forum_threads")
    .select("id, slug, author_id, status, is_locked, deleted_at")
    .eq("id", threadId)
    .maybeSingle();

  if (error) {
    translateForumDbError(error, "getThreadAuthorAndStatus", status);
  }

  if (!data) return null;
  return {
    id: data.id,
    slug: data.slug,
    authorId: data.author_id,
    status: data.status,
    isLocked: data.is_locked,
    deletedAt: data.deleted_at,
  };
}

export async function listRelatedThreads(
  excludeThreadId: string,
  limit = 4
): Promise<ForumThreadSummary[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("forum_threads")
    .select(THREAD_SELECT)
    .eq("status", "published")
    .is("deleted_at", null)
    .neq("id", excludeThreadId)
    .order("last_activity_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);

  if (error) {
    translateForumDbError(error, "listRelatedThreads", status);
  }

  const rows = (data ?? []) as unknown as JoinedThreadRow[];
  return Promise.all(
    rows.map(async (row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      excerpt: extractPlainTextExcerpt(row.content),
      status: row.status as ForumContentStatus,
      isPinned: row.is_pinned,
      isLocked: row.is_locked,
      viewCount: Number(row.view_count ?? 0),
      replyCount: Number(row.reply_count ?? 0),
      reactionCount: Number(row.reaction_count ?? 0),
      lastActivityAt: row.last_activity_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      category: row.category
        ? mapCategoryRow(row.category)
        : fallbackCategory(row.category_id),
      author: await mapAuthor(row.author_id, row.author, null),
    }))
  );
}

export async function insertThreadRow(input: {
  categoryId: string;
  authorId: string;
  title: string;
  slug: string;
  content: string;
}): Promise<{ id: string; slug: string }> {
  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("forum_threads")
    .insert({
      category_id: input.categoryId,
      author_id: input.authorId,
      title: input.title,
      slug: input.slug,
      content: input.content,
    })
    .select("id, slug")
    .single();

  if (error) {
    translateForumDbError(error, "insertThreadRow", status);
  }

  return data;
}

export async function updateThreadRow(input: {
  threadId: string;
  categoryId: string;
  title: string;
  content: string;
}): Promise<{ id: string; slug: string }> {
  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("forum_threads")
    .update({
      category_id: input.categoryId,
      title: input.title,
      content: input.content,
    })
    .eq("id", input.threadId)
    .select("id, slug")
    .single();

  if (error) {
    translateForumDbError(error, "updateThreadRow", status);
  }

  return data;
}

export async function softDeleteThreadRpc(threadId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error, status } = await supabase.rpc(
    "soft_delete_forum_thread",
    {
      p_thread_id: threadId,
    }
  );

  if (error) {
    translateForumDbError(error, "softDeleteThreadRpc", status);
  }

  return Boolean(data);
}

export async function recordThreadViewRpc(
  threadId: string
): Promise<number | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("record_forum_thread_view", {
    p_thread_id: threadId,
  });

  if (error) {
    return null;
  }

  return typeof data === "number" ? data : null;
}
