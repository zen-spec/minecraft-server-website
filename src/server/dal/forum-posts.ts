import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { resolveAuthorizedAvatarUrl } from "@/lib/supabase/storage";
import { translateForumDbError } from "@/server/dal/forum-errors";
import type {
  ForumContentStatus,
  ForumPostItem,
} from "@/features/forum/types/forum";

interface JoinedAuthorRow {
  id: string;
  username: string;
  display_name: string;
  minecraft_ign: string | null;
  avatar_path: string | null;
  is_public: boolean;
}

interface JoinedPostRow {
  id: string;
  thread_id: string;
  author_id: string;
  parent_id: string | null;
  depth: number;
  content: string;
  status: string;
  reaction_count: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  author: JoinedAuthorRow | null;
}

const POST_SELECT =
  "id, thread_id, author_id, parent_id, depth, content, status, reaction_count, created_at, updated_at, deleted_at, author:profiles!forum_posts_author_id_fkey(id, username, display_name, minecraft_ign, avatar_path, is_public)" as const;

export async function listThreadPosts(
  threadId: string,
  options?: {
    viewerUserId?: string | null;
    includeModerated?: boolean;
  }
): Promise<ForumPostItem[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = await createClient();
  let query = supabase
    .from("forum_posts")
    .select(POST_SELECT)
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .limit(200);

  if (!options?.includeModerated) {
    query = query.eq("status", "published").is("deleted_at", null);
  }

  const { data, error, status } = await query;
  if (error) {
    translateForumDbError(error, "listThreadPosts", status);
  }

  const rows = (data ?? []) as unknown as JoinedPostRow[];
  const viewerId = options?.viewerUserId ?? null;

  let likedPostIds = new Set<string>();
  if (viewerId && rows.length > 0) {
    const postIds = rows.map((r) => r.id);
    const { data: likesData } = await supabase
      .from("forum_post_likes")
      .select("post_id")
      .eq("user_id", viewerId)
      .in("post_id", postIds);

    likedPostIds = new Set((likesData ?? []).map((l) => l.post_id));
  }

  const flatNodes: ForumPostItem[] = await Promise.all(
    rows.map(async (row) => {
      const avatarUrl = row.author
        ? await resolveAuthorizedAvatarUrl(
            {
              id: row.author.id,
              avatarPath: row.author.avatar_path,
              isPublic: row.author.is_public,
            },
            viewerId
          )
        : null;

      return {
        id: row.id,
        threadId: row.thread_id,
        parentId: row.parent_id,
        depth: row.depth,
        content: row.content,
        status: row.status as ForumContentStatus,
        reactionCount: Number(row.reaction_count ?? 0),
        viewerHasLiked: likedPostIds.has(row.id),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        deletedAt: row.deleted_at,
        author: row.author
          ? {
              id: row.author.id,
              username: row.author.username,
              displayName: row.author.display_name,
              minecraftIgn: row.author.minecraft_ign,
              avatarUrl,
            }
          : {
              id: row.author_id,
              username: "member",
              displayName: "Community Member",
              minecraftIgn: null,
              avatarUrl: null,
            },
        replies: [],
      };
    })
  );

  // Build bounded reply tree (max depth = 2)
  const byId = new Map<string, ForumPostItem>();
  for (const node of flatNodes) {
    byId.set(node.id, node);
  }

  const roots: ForumPostItem[] = [];
  for (const node of flatNodes) {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId)!.replies.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export async function getPostById(postId: string): Promise<{
  id: string;
  threadId: string;
  authorId: string;
  depth: number;
  status: string;
  deletedAt: string | null;
} | null> {
  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("forum_posts")
    .select("id, thread_id, author_id, depth, status, deleted_at")
    .eq("id", postId)
    .maybeSingle();

  if (error) {
    translateForumDbError(error, "getPostById", status);
  }

  if (!data) return null;
  return {
    id: data.id,
    threadId: data.thread_id,
    authorId: data.author_id,
    depth: data.depth,
    status: data.status,
    deletedAt: data.deleted_at,
  };
}

export async function insertPostRow(input: {
  threadId: string;
  authorId: string;
  parentId?: string | null;
  content: string;
}): Promise<{ id: string }> {
  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("forum_posts")
    .insert({
      thread_id: input.threadId,
      author_id: input.authorId,
      parent_id: input.parentId ?? null,
      content: input.content,
    })
    .select("id")
    .single();

  if (error) {
    translateForumDbError(error, "insertPostRow", status);
  }

  return data;
}

export async function updatePostRow(input: {
  postId: string;
  content: string;
}): Promise<{ id: string; threadId: string }> {
  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("forum_posts")
    .update({ content: input.content })
    .eq("id", input.postId)
    .select("id, thread_id")
    .single();

  if (error) {
    translateForumDbError(error, "updatePostRow", status);
  }

  return { id: data.id, threadId: data.thread_id };
}

export async function softDeletePostRpc(postId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error, status } = await supabase.rpc("soft_delete_forum_post", {
    p_post_id: postId,
  });

  if (error) {
    translateForumDbError(error, "softDeletePostRpc", status);
  }

  return Boolean(data);
}
