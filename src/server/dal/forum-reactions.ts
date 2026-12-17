import "server-only";
import { createClient } from "@/lib/supabase/server";
import { translateForumDbError } from "@/server/dal/forum-errors";

export async function toggleThreadLikeRow(
  threadId: string,
  userId: string
): Promise<{ liked: boolean }> {
  const supabase = await createClient();

  const { data: existing, error: selectError, status: selectStatus } = await supabase
    .from("forum_thread_likes")
    .select("id")
    .eq("thread_id", threadId)
    .eq("user_id", userId)
    .maybeSingle();

  if (selectError) {
    translateForumDbError(selectError, "toggleThreadLikeRow.select", selectStatus);
  }

  if (existing) {
    const { error: delError, status: delStatus } = await supabase
      .from("forum_thread_likes")
      .delete()
      .eq("id", existing.id)
      .eq("user_id", userId);

    if (delError) {
      translateForumDbError(delError, "toggleThreadLikeRow.delete", delStatus);
    }
    return { liked: false };
  }

  const { error: insError, status: insStatus } = await supabase
    .from("forum_thread_likes")
    .insert({ thread_id: threadId, user_id: userId });

  if (insError) {
    translateForumDbError(insError, "toggleThreadLikeRow.insert", insStatus);
  }

  return { liked: true };
}

export async function togglePostLikeRow(
  postId: string,
  userId: string
): Promise<{ liked: boolean }> {
  const supabase = await createClient();

  const { data: existing, error: selectError, status: selectStatus } = await supabase
    .from("forum_post_likes")
    .select("id")
    .eq("post_id", postId)
    .eq("user_id", userId)
    .maybeSingle();

  if (selectError) {
    translateForumDbError(selectError, "togglePostLikeRow.select", selectStatus);
  }

  if (existing) {
    const { error: delError, status: delStatus } = await supabase
      .from("forum_post_likes")
      .delete()
      .eq("id", existing.id)
      .eq("user_id", userId);

    if (delError) {
      translateForumDbError(delError, "togglePostLikeRow.delete", delStatus);
    }
    return { liked: false };
  }

  const { error: insError, status: insStatus } = await supabase
    .from("forum_post_likes")
    .insert({ post_id: postId, user_id: userId });

  if (insError) {
    translateForumDbError(insError, "togglePostLikeRow.insert", insStatus);
  }

  return { liked: true };
}
