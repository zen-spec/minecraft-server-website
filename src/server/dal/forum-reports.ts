import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { translateForumDbError } from "@/server/dal/forum-errors";
import { extractPlainTextExcerpt } from "@/features/forum/utils/safe-markdown";
import type {
  ForumReportItem,
  ForumReportStatus,
} from "@/features/forum/types/forum";

export async function insertReportRow(input: {
  reporterId: string;
  threadId?: string | null;
  postId?: string | null;
  reason: string;
  description?: string | null;
}): Promise<{ id: string }> {
  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("forum_reports")
    .insert({
      reporter_id: input.reporterId,
      thread_id: input.threadId ?? null,
      post_id: input.postId ?? null,
      reason: input.reason,
      description: input.description ?? null,
    })
    .select("id")
    .single();

  if (error) {
    translateForumDbError(error, "insertReportRow", status);
  }

  return data;
}

export async function listReportsForStaffDal(options?: {
  statusFilter?: ForumReportStatus | "all";
  limit?: number;
}): Promise<ForumReportItem[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = await createClient();
  let query = supabase
    .from("forum_reports")
    .select(
      "id, reporter_id, thread_id, post_id, reason, description, status, reviewed_at, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(Math.min(100, options?.limit ?? 50));

  if (options?.statusFilter && options.statusFilter !== "all") {
    query = query.eq("status", options.statusFilter);
  }

  const { data, error, status } = await query;
  if (error) {
    translateForumDbError(error, "listReportsForStaffDal", status);
  }

  const rows = data ?? [];
  if (rows.length === 0) {
    return [];
  }

  const reporterIds = [...new Set(rows.map((r) => r.reporter_id))];
  const threadIds = [
    ...new Set(rows.map((r) => r.thread_id).filter((id): id is string => Boolean(id))),
  ];
  const postIds = [
    ...new Set(rows.map((r) => r.post_id).filter((id): id is string => Boolean(id))),
  ];

  const [reportersRes, threadsRes, postsRes] = await Promise.all([
    reporterIds.length > 0
      ? supabase.from("profiles").select("id, username").in("id", reporterIds)
      : Promise.resolve({ data: [] }),
    threadIds.length > 0
      ? supabase
          .from("forum_threads")
          .select("id, slug, title")
          .in("id", threadIds)
      : Promise.resolve({ data: [] }),
    postIds.length > 0
      ? supabase
          .from("forum_posts")
          .select("id, content")
          .in("id", postIds)
      : Promise.resolve({ data: [] }),
  ]);

  const reporterMap = new Map(
    (reportersRes.data ?? []).map((p) => [p.id, p.username])
  );
  const threadMap = new Map(
    (threadsRes.data ?? []).map((t) => [t.id, t])
  );
  const postMap = new Map(
    (postsRes.data ?? []).map((p) => [p.id, extractPlainTextExcerpt(p.content, 120)])
  );

  return rows.map((row) => {
    const thread = row.thread_id ? threadMap.get(row.thread_id) : undefined;
    return {
      id: row.id,
      reason: row.reason,
      description: row.description,
      status: row.status as ForumReportStatus,
      createdAt: row.created_at,
      reviewedAt: row.reviewed_at,
      reporterUsername: reporterMap.get(row.reporter_id) ?? null,
      threadId: row.thread_id,
      threadSlug: thread?.slug ?? null,
      threadTitle: thread?.title ?? null,
      postId: row.post_id,
      postExcerpt: row.post_id ? (postMap.get(row.post_id) ?? null) : null,
    };
  });
}
