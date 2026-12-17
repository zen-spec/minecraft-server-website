"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CornerDownRight,
  EyeOff,
  Heart,
  Loader2,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SafeMarkdown } from "@/features/forum/utils/safe-markdown";
import { ReportDialog } from "@/features/forum/components/report-dialog";
import {
  createPostAction,
  deletePostAction,
  moderatePostAction,
  togglePostLikeAction,
  updatePostAction,
} from "@/features/forum/actions/forum-actions";
import { MAX_REPLY_DEPTH } from "@/features/forum/schemas/forum-schemas";
import type { ForumPostItem } from "@/features/forum/types/forum";
import type { StaffRole } from "@/types/auth";
import { cn } from "@/lib/utils";

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

interface ForumPostNodeProps {
  post: ForumPostItem;
  threadId: string;
  threadSlug: string;
  isThreadLocked: boolean;
  currentUserId: string | null;
  staffRole: StaffRole | null;
}

function ForumPostNode({
  post,
  threadId,
  threadSlug,
  isThreadLocked,
  currentUserId,
  staffRole,
}: ForumPostNodeProps) {
  const router = useRouter();
  const [liked, setLiked] = useState(post.viewerHasLiked);
  const [likeCount, setLikeCount] = useState(post.reactionCount);
  const [liking, setLiking] = useState(false);

  const [replyOpen, setReplyOpen] = useState(false);
  const [replyContent, setReplyContent] = useState("");
  const [replying, setReplying] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content);
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleting, setDeleting] = useState(false);
  const [moderating, setModerating] = useState(false);

  const isAuthor = Boolean(currentUserId && currentUserId === post.author.id);
  const canReply =
    Boolean(currentUserId) &&
    !isThreadLocked &&
    post.depth < MAX_REPLY_DEPTH &&
    post.status === "published" &&
    !post.deletedAt;

  async function handleToggleLike() {
    if (!currentUserId) {
      toast.info("Log in to like replies.");
      return;
    }
    setLiking(true);
    const res = await togglePostLikeAction(post.id, threadSlug);
    setLiking(false);

    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Unable to update reply reaction.");
      return;
    }

    setLiked(res.data.liked);
    setLikeCount((prev) =>
      res.data!.liked ? prev + 1 : Math.max(0, prev - 1)
    );
  }

  async function handleReplySubmit(e: React.FormEvent) {
    e.preventDefault();
    setReplying(true);
    const res = await createPostAction(
      {
        threadId,
        parentId: post.id,
        content: replyContent,
      },
      threadSlug
    );
    setReplying(false);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to post nested reply.");
      return;
    }

    setReplyContent("");
    setReplyOpen(false);
    toast.success("Reply posted.");
    router.refresh();
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    setSavingEdit(true);
    const res = await updatePostAction(
      { postId: post.id, content: editContent },
      threadSlug
    );
    setSavingEdit(false);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to update reply.");
      return;
    }

    setEditing(false);
    toast.success("Reply updated.");
    router.refresh();
  }

  async function handleDelete() {
    setDeleting(true);
    const res = await deletePostAction(post.id, threadSlug);
    setDeleting(false);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to remove reply.");
      return;
    }

    toast.success("Reply removed.");
    router.refresh();
  }

  async function handleModerate(action: "hide" | "restore" | "remove") {
    setModerating(true);
    const res = await moderatePostAction({ postId: post.id, action }, threadSlug);
    setModerating(false);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to moderate reply.");
      return;
    }

    toast.success(`Reply ${action} action applied.`);
    router.refresh();
  }

  return (
    <div
      className={cn(
        "space-y-3",
        post.depth > 0 && "ml-4 border-l border-[#2a3148] pl-4 sm:ml-8 sm:pl-5"
      )}
    >
      <article className="rounded-xl border border-[#242a3f] bg-[#11131c] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/members/${post.author.username}`}
            className="inline-flex items-center gap-2.5 group"
          >
            <UserAvatar
              username={post.author.username}
              displayName={post.author.displayName}
              avatarUrl={post.author.avatarUrl}
              size="md"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-[#f1f3f9] group-hover:text-[#a594ff]">
                  {post.author.displayName}
                </span>
                {post.author.minecraftIgn ? (
                  <span className="font-mono text-xs text-[#8e98b5]">
                    {post.author.minecraftIgn}
                  </span>
                ) : null}
                {post.status !== "published" ? (
                  <Badge tone="rose">{post.status}</Badge>
                ) : null}
              </div>
              <p className="text-xs text-[#8e98b5]">
                {formatDateTime(post.createdAt)}
                {post.updatedAt !== post.createdAt ? " · edited" : ""}
              </p>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {isAuthor && !isThreadLocked && post.status === "published" ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditing((prev) => !prev);
                    setEditContent(post.content);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="text-[#fca5b1] hover:text-[#fca5b1]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{deleting ? "Deleting..." : "Delete"}</span>
                </Button>
              </>
            ) : null}

            {staffRole ? (
              post.status === "published" ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={moderating}
                  onClick={() => handleModerate("hide")}
                  className="text-[#fcd374]"
                >
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hide</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={moderating}
                  onClick={() => handleModerate("restore")}
                  className="text-[#34d399]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Restore</span>
                </Button>
              )
            ) : null}
          </div>
        </div>

        <div className="mt-4">
          {editing ? (
            <form onSubmit={handleSaveEdit} className="space-y-3">
              <Textarea
                rows={4}
                maxLength={4000}
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                required
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={savingEdit}>
                  {savingEdit ? "Saving..." : "Save Reply"}
                </Button>
              </div>
            </form>
          ) : (
            <SafeMarkdown content={post.content} />
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {canReply ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setReplyOpen((prev) => !prev)}
              >
                <CornerDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reply</span>
              </Button>
            ) : null}
            {currentUserId && !isAuthor && post.status === "published" ? (
              <ReportDialog postId={post.id} targetLabel="Reply" />
            ) : null}
          </div>

          <button
            type="button"
            disabled={liking}
            onClick={handleToggleLike}
            aria-pressed={liked}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              liked
                ? "border-[#6552e8] bg-[#1c183b] text-[#c5baff]"
                : "border-[#2d3550] bg-[#171a26] text-[#adb6cf] hover:text-[#f1f3f9]"
            }`}
          >
            <Heart className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="tabular-nums">{likeCount}</span>
          </button>
        </div>

        {replyOpen ? (
          <form
            onSubmit={handleReplySubmit}
            className="mt-4 border-t border-[#242a3f] pt-4 space-y-3"
          >
            <Textarea
              rows={3}
              maxLength={4000}
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              placeholder={`Reply to ${post.author.displayName}...`}
              required
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setReplyOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={replying}>
                {replying ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Posting...</span>
                  </>
                ) : (
                  <span>Post Reply</span>
                )}
              </Button>
            </div>
          </form>
        ) : null}
      </article>

      {post.replies.length > 0 ? (
        <div className="space-y-3">
          {post.replies.map((child) => (
            <ForumPostNode
              key={child.id}
              post={child}
              threadId={threadId}
              threadSlug={threadSlug}
              isThreadLocked={isThreadLocked}
              currentUserId={currentUserId}
              staffRole={staffRole}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function ForumPostTree({
  posts,
  threadId,
  threadSlug,
  isThreadLocked,
  currentUserId,
  staffRole,
}: {
  posts: ForumPostItem[];
  threadId: string;
  threadSlug: string;
  isThreadLocked: boolean;
  currentUserId: string | null;
  staffRole: StaffRole | null;
}) {
  if (posts.length === 0) {
    return (
      <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-6 text-sm text-[#adb6cf]">
        No replies yet. Be the first member to respond below.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {posts.map((post) => (
        <ForumPostNode
          key={post.id}
          post={post}
          threadId={threadId}
          threadSlug={threadSlug}
          isThreadLocked={isThreadLocked}
          currentUserId={currentUserId}
          staffRole={staffRole}
        />
      ))}
    </div>
  );
}
