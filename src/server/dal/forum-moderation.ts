import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { translateForumDbError } from "@/server/dal/forum-errors";
import type {
  ForumModerationLogItem,
  ForumPostModerationAction,
  ForumReportStatus,
  ForumThreadModerationAction,
} from "@/features/forum/types/forum";

export async function moderateThreadRpc(input: {
  threadId: string;
  action: ForumThreadModerationAction;
  reason?: string | null;
}) {
  const supabase = await createClient();
  const { data, error, status } = await supabase.rpc("moderate_forum_thread", {
    p_thread_id: input.threadId,
    p_action: input.action,
    p_reason: input.reason ?? null,
  });

  if (error) {
    translateForumDbError(error, "moderateThreadRpc", status);
  }

  return data;
}

export async function moderatePostRpc(input: {
  postId: string;
  action: ForumPostModerationAction;
  reason?: string | null;
}) {
  const supabase = await createClient();
  const { data, error, status } = await supabase.rpc("moderate_forum_post", {
    p_post_id: input.postId,
    p_action: input.action,
    p_reason: input.reason ?? null,
  });

  if (error) {
    translateForumDbError(error, "moderatePostRpc", status);
  }

  return data;
}

export async function reviewReportRpc(input: {
  reportId: string;
  status: Exclude<ForumReportStatus, "pending">;
  reason?: string | null;
}) {
  const supabase = await createClient();
  const { data, error, status } = await supabase.rpc("review_forum_report", {
    p_report_id: input.reportId,
    p_status: input.status,
    p_reason: input.reason ?? null,
  });

  if (error) {
    translateForumDbError(error, "reviewReportRpc", status);
  }

  return data;
}

export async function listModerationLogsForStaffDal(
  limit = 40
): Promise<ForumModerationLogItem[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("forum_moderation_logs")
    .select("id, moderator_id, action, target_type, target_id, reason, created_at")
    .order("created_at", { ascending: false })
    .limit(Math.min(100, limit));

  if (error) {
    translateForumDbError(error, "listModerationLogsForStaffDal", status);
  }

  const rows = data ?? [];
  if (rows.length === 0) {
    return [];
  }

  const modIds = [...new Set(rows.map((r) => r.moderator_id))];
  const { data: mods } = await supabase
    .from("profiles")
    .select("id, username")
    .in("id", modIds);

  const modMap = new Map((mods ?? []).map((m) => [m.id, m.username]));

  return rows.map((row) => ({
    id: row.id,
    moderatorUsername: modMap.get(row.moderator_id) ?? null,
    action: row.action,
    targetType: row.target_type as ForumModerationLogItem["targetType"],
    targetId: row.target_id,
    reason: row.reason,
    createdAt: row.created_at,
  }));
}
