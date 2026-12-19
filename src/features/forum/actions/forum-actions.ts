"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { logServerError } from "@/lib/logging/server-logger";
import { AuthorizationError } from "@/lib/security/authorization";
import { ForumRepositoryError } from "@/server/dal/forum-errors";
import {
  createPostSchema,
  createReportSchema,
  createThreadSchema,
  manageCategorySchema,
  moderatePostSchema,
  moderateThreadSchema,
  reviewReportSchema,
  updatePostSchema,
  updateThreadSchema,
} from "@/features/forum/schemas/forum-schemas";
import {
  createPost,
  createReport,
  createThread,
  deletePost,
  deleteThread,
  manageCategory,
  moderatePost,
  moderateThread,
  reviewReport,
  toggleBookmark,
  togglePostLike,
  toggleThreadLike,
  updatePost,
  updateThread,
} from "@/features/forum/services/forum-service";
import type { ActionResult } from "@/types/auth";

function handleForumActionError(
  err: unknown,
  operation: string
): ActionResult<never> {
  if (err instanceof AuthorizationError) {
    return {
      ok: false,
      error: err.message,
      code: err.status === 401 ? "UNAUTHORIZED" : err.status === 403 ? "FORBIDDEN" : "NOT_FOUND",
    };
  }
  if (err instanceof ForumRepositoryError) {
    const suffix = err.correlationId ? ` (Ref: ${err.correlationId})` : "";
    return {
      ok: false,
      error:
        err.code === "DUPLICATE" || err.code === "LOCKED" || err.code === "DEPTH_EXCEEDED"
          ? err.message
          : `${err.message}${suffix}`,
      code: err.code,
    };
  }
  const ref = logServerError({
    scope: "forum.actions",
    operation,
    code: "FORUM_ACTION_FAILED",
    message: err instanceof Error ? err.message : "Unknown forum action error",
  });
  return {
    ok: false,
    error: `Unable to complete this action right now (Ref: ${ref}).`,
    code: "FORUM_ACTION_FAILED",
  };
}

export async function createThreadAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; slug: string }>> {
  const parsed = createThreadSchema.safeParse(rawInput);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid discussion details.",
      fieldErrors,
      code: "VALIDATION_ERROR",
    };
  }

  try {
    const created = await createThread(parsed.data);
    revalidatePath("/forum");
    return { ok: true, data: created };
  } catch (err) {
    return handleForumActionError(err, "createThreadAction");
  }
}

export async function updateThreadAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; slug: string }>> {
  const parsed = updateThreadSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid thread update.",
      code: "VALIDATION_ERROR",
    };
  }

  try {
    const updated = await updateThread(parsed.data);
    revalidatePath("/forum");
    revalidatePath(`/forum/${updated.slug}`);
    return { ok: true, data: updated };
  } catch (err) {
    return handleForumActionError(err, "updateThreadAction");
  }
}

export async function deleteThreadAction(
  threadId: string
): Promise<ActionResult<{ deleted: boolean }>> {
  if (!threadId) {
    return { ok: false, error: "Missing thread identifier.", code: "VALIDATION_ERROR" };
  }
  try {
    await deleteThread(threadId);
    revalidatePath("/forum");
    return { ok: true, data: { deleted: true } };
  } catch (err) {
    return handleForumActionError(err, "deleteThreadAction");
  }
}

export async function createPostAction(
  rawInput: unknown,
  threadSlug?: string
): Promise<ActionResult<{ id: string }>> {
  const parsed = createPostSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid reply content.",
      code: "VALIDATION_ERROR",
    };
  }

  try {
    const created = await createPost(parsed.data);
    revalidatePath("/forum");
    if (threadSlug) revalidatePath(`/forum/${threadSlug}`);
    return { ok: true, data: created };
  } catch (err) {
    return handleForumActionError(err, "createPostAction");
  }
}

export async function updatePostAction(
  rawInput: unknown,
  threadSlug?: string
): Promise<ActionResult<{ id: string }>> {
  const parsed = updatePostSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid reply edit.",
      code: "VALIDATION_ERROR",
    };
  }

  try {
    const updated = await updatePost(parsed.data);
    if (threadSlug) revalidatePath(`/forum/${threadSlug}`);
    return { ok: true, data: { id: updated.id } };
  } catch (err) {
    return handleForumActionError(err, "updatePostAction");
  }
}

export async function deletePostAction(
  postId: string,
  threadSlug?: string
): Promise<ActionResult<{ deleted: boolean }>> {
  try {
    await deletePost(postId);
    revalidatePath("/forum");
    if (threadSlug) revalidatePath(`/forum/${threadSlug}`);
    return { ok: true, data: { deleted: true } };
  } catch (err) {
    return handleForumActionError(err, "deletePostAction");
  }
}

export async function toggleThreadLikeAction(
  threadId: string,
  threadSlug?: string
): Promise<ActionResult<{ liked: boolean }>> {
  try {
    const res = await toggleThreadLike(threadId);
    revalidatePath("/forum");
    if (threadSlug) revalidatePath(`/forum/${threadSlug}`);
    return { ok: true, data: res };
  } catch (err) {
    return handleForumActionError(err, "toggleThreadLikeAction");
  }
}

export async function togglePostLikeAction(
  postId: string,
  threadSlug?: string
): Promise<ActionResult<{ liked: boolean }>> {
  try {
    const res = await togglePostLike(postId);
    if (threadSlug) revalidatePath(`/forum/${threadSlug}`);
    return { ok: true, data: res };
  } catch (err) {
    return handleForumActionError(err, "togglePostLikeAction");
  }
}

export async function toggleBookmarkAction(
  threadId: string,
  threadSlug?: string
): Promise<ActionResult<{ bookmarked: boolean }>> {
  try {
    const res = await toggleBookmark(threadId);
    if (threadSlug) revalidatePath(`/forum/${threadSlug}`);
    return { ok: true, data: res };
  } catch (err) {
    return handleForumActionError(err, "toggleBookmarkAction");
  }
}

export async function createReportAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  const parsed = createReportSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid report submission.",
      code: "VALIDATION_ERROR",
    };
  }

  try {
    const created = await createReport(parsed.data);
    revalidatePath("/forum/moderation");
    return { ok: true, data: created };
  } catch (err) {
    return handleForumActionError(err, "createReportAction");
  }
}

export async function moderateThreadAction(
  rawInput: unknown,
  threadSlug?: string
): Promise<ActionResult<{ ok: boolean }>> {
  const parsed = moderateThreadSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid moderation input.",
      code: "VALIDATION_ERROR",
    };
  }

  try {
    await moderateThread(parsed.data);
    revalidatePath("/forum");
    revalidatePath("/forum/moderation");
    if (threadSlug) revalidatePath(`/forum/${threadSlug}`);
    return { ok: true, data: { ok: true } };
  } catch (err) {
    return handleForumActionError(err, "moderateThreadAction");
  }
}

export async function moderatePostAction(
  rawInput: unknown,
  threadSlug?: string
): Promise<ActionResult<{ ok: boolean }>> {
  const parsed = moderatePostSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid reply moderation input.",
      code: "VALIDATION_ERROR",
    };
  }

  try {
    await moderatePost(parsed.data);
    revalidatePath("/forum/moderation");
    if (threadSlug) revalidatePath(`/forum/${threadSlug}`);
    return { ok: true, data: { ok: true } };
  } catch (err) {
    return handleForumActionError(err, "moderatePostAction");
  }
}

export async function reviewReportAction(
  rawInput: unknown
): Promise<ActionResult<{ ok: boolean }>> {
  const parsed = reviewReportSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid report review input.",
      code: "VALIDATION_ERROR",
    };
  }

  try {
    await reviewReport(parsed.data);
    revalidatePath("/forum/moderation");
    return { ok: true, data: { ok: true } };
  } catch (err) {
    return handleForumActionError(err, "reviewReportAction");
  }
}

export async function manageCategoryAction(
  rawInput: unknown
): Promise<ActionResult<{ ok: boolean }>> {
  const parsed = manageCategorySchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid category update.",
      code: "VALIDATION_ERROR",
    };
  }

  try {
    await manageCategory(parsed.data);
    revalidateTag("forum-categories");
    revalidatePath("/forum");
    revalidatePath("/forum/create");
    revalidatePath("/forum/moderation");
    return { ok: true, data: { ok: true } };
  } catch (err) {
    return handleForumActionError(err, "manageCategoryAction");
  }
}
