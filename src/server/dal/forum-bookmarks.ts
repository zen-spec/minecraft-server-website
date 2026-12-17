import "server-only";
import { createClient } from "@/lib/supabase/server";
import { translateForumDbError } from "@/server/dal/forum-errors";

export async function toggleBookmarkRow(
  threadId: string,
  userId: string
): Promise<{ bookmarked: boolean }> {
  const supabase = await createClient();

  const { data: existing, error: selectError, status: selectStatus } = await supabase
    .from("forum_bookmarks")
    .select("id")
    .eq("thread_id", threadId)
    .eq("user_id", userId)
    .maybeSingle();

  if (selectError) {
    translateForumDbError(selectError, "toggleBookmarkRow.select", selectStatus);
  }

  if (existing) {
    const { error: delError, status: delStatus } = await supabase
      .from("forum_bookmarks")
      .delete()
      .eq("id", existing.id)
      .eq("user_id", userId);

    if (delError) {
      translateForumDbError(delError, "toggleBookmarkRow.delete", delStatus);
    }
    return { bookmarked: false };
  }

  const { error: insError, status: insStatus } = await supabase
    .from("forum_bookmarks")
    .insert({ thread_id: threadId, user_id: userId });

  if (insError) {
    translateForumDbError(insError, "toggleBookmarkRow.insert", insStatus);
  }

  return { bookmarked: true };
}
