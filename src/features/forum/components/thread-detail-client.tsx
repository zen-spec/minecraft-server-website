"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  EyeOff,
  Heart,
  Loader2,
  Lock,
  Pencil,
  Pin,
  RotateCcw,
  Share2,
  ShieldAlert,
  Trash2,
  Unlock,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ForumCategoryBadge } from "@/features/forum/components/forum-category-badge";
import { ForumPostTree } from "@/features/forum/components/forum-post-tree";
import { ReportDialog } from "@/features/forum/components/report-dialog";
import { SafeMarkdown } from "@/features/forum/utils/safe-markdown";
import {
  createPostAction,
  deleteThreadAction,
  moderateThreadAction,
  toggleBookmarkAction,
  toggleThreadLikeAction,
  updateThreadAction,
} from "@/features/forum/actions/forum-actions";
import { forumPostContentSchema } from "@/features/forum/schemas/forum-schemas";
import type {
  ForumCategoryItem,
  ForumPostItem,
  ForumThreadDetail,
  ForumThreadModerationAction,
  ForumThreadSummary,
} from "@/features/forum/types/forum";
import type { StaffRole } from "@/types/auth";

const replyFormSchema = z.object({
  content: forumPostContentSchema,
});
type ReplyFormValues = z.infer<typeof replyFormSchema>;

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function ThreadDetailClient({
  thread,
  posts,
  relatedDiscussions,
  categories,
  currentUserId,
  staffRole,
}: {
  thread: ForumThreadDetail;
  posts: ForumPostItem[];
  relatedDiscussions: ForumThreadSummary[];
  categories: ForumCategoryItem[];
  currentUserId: string | null;
  staffRole: StaffRole | null;
}) {
  const router = useRouter();
  const [liked, setLiked] = useState(thread.viewerHasLiked);
  const [likeCount, setLikeCount] = useState(thread.reactionCount);
  const [bookmarked, setBookmarked] = useState(thread.viewerHasBookmarked);
  const [reacting, setReacting] = useState(false);
  const [bookmarking, setBookmarking] = useState(false);

  const [editingThread, setEditingThread] = useState(false);
  const [editTitle, setEditTitle] = useState(thread.title);
  const [editCategoryId, setEditCategoryId] = useState(thread.category.id);
  const [editContent, setEditContent] = useState(thread.content);
  const [savingThread, setSavingThread] = useState(false);
  const [deletingThread, setDeletingThread] = useState(false);
  const [moderating, setModerating] = useState(false);

  const isAuthor = Boolean(currentUserId && currentUserId === thread.author.id);

  // Scoped Realtime listener for live replies on this thread only
  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const supabase = createClient();
    const channel = supabase
      .channel(`forum-thread-${thread.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "forum_posts",
          filter: `thread_id=eq.${thread.id}`,
        },
        () => {
          router.refresh();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [router, thread.id]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ReplyFormValues>({
    resolver: zodResolver(replyFormSchema),
  });

  async function handleShare() {
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Thread link copied to clipboard.");
    } catch {
      toast.info("Copy this thread URL from your browser address bar.");
    }
  }

  async function handleLike() {
    if (!currentUserId) {
      toast.info("Log in to like discussions.");
      return;
    }
    setReacting(true);
    const res = await toggleThreadLikeAction(thread.id, thread.slug);
    setReacting(false);

    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Unable to update reaction.");
      return;
    }

    setLiked(res.data.liked);
    setLikeCount((prev) =>
      res.data!.liked ? prev + 1 : Math.max(0, prev - 1)
    );
  }

  async function handleBookmark() {
    if (!currentUserId) {
      toast.info("Log in to bookmark discussions.");
      return;
    }
    setBookmarking(true);
    const res = await toggleBookmarkAction(thread.id, thread.slug);
    setBookmarking(false);

    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Unable to update bookmark.");
      return;
    }

    setBookmarked(res.data.bookmarked);
    toast.success(
      res.data.bookmarked ? "Saved to your bookmarks." : "Removed from bookmarks."
    );
  }

  async function onSubmitReply(values: ReplyFormValues) {
    if (!currentUserId) {
      toast.info("Log in to post replies.");
      return;
    }

    const res = await createPostAction(
      {
        threadId: thread.id,
        parentId: null,
        content: values.content,
      },
      thread.slug
    );

    if (!res.ok) {
      toast.error(res.error ?? "Unable to post reply.");
      return;
    }

    reset();
    toast.success("Reply published.");
    router.refresh();
  }

  async function handleSaveThreadEdit(e: React.FormEvent) {
    e.preventDefault();
    setSavingThread(true);
    const res = await updateThreadAction({
      threadId: thread.id,
      title: editTitle,
      categoryId: editCategoryId,
      content: editContent,
    });
    setSavingThread(false);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to update discussion.");
      return;
    }

    setEditingThread(false);
    toast.success("Discussion updated.");
    router.refresh();
  }

  async function handleDeleteThread() {
    setDeletingThread(true);
    const res = await deleteThreadAction(thread.id);
    setDeletingThread(false);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to delete discussion.");
      return;
    }

    toast.success("Discussion deleted.");
    router.push("/forum");
    router.refresh();
  }

  async function handleModerateThread(action: ForumThreadModerationAction) {
    setModerating(true);
    const res = await moderateThreadAction(
      { threadId: thread.id, action },
      thread.slug
    );
    setModerating(false);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to apply moderation action.");
      return;
    }

    toast.success(`Moderation action "${action}" applied.`);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Forum", href: "/forum" },
          { label: thread.title },
        ]}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-8">
          <article className="rounded-xl border border-[#242a3f] bg-[#11131c] p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2.5">
              <ForumCategoryBadge category={thread.category} />
              {thread.isPinned ? (
                <Badge tone="amber">
                  <Pin className="h-3 w-3" aria-hidden="true" />
                  <span>Pinned</span>
                </Badge>
              ) : null}
              {thread.isLocked ? (
                <Badge tone="slate">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  <span>Locked</span>
                </Badge>
              ) : null}
              {thread.status !== "published" ? (
                <Badge tone="rose">{thread.status}</Badge>
              ) : null}
              <span className="text-xs text-[#8e98b5]">
                Published {formatDate(thread.createdAt)}
              </span>
              <span className="text-xs text-[#8e98b5] tabular-nums">
                · {thread.viewCount} views
              </span>
            </div>

            <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#f1f3f9] sm:text-3xl">
              {thread.title}
            </h1>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-y border-[#242a3f] py-4">
              <Link
                href={`/members/${thread.author.username}`}
                className="inline-flex items-center gap-3 group"
              >
                <UserAvatar
                  username={thread.author.username}
                  displayName={thread.author.displayName}
                  avatarUrl={thread.author.avatarUrl}
                  size="md"
                />
                <div>
                  <p className="text-sm font-semibold text-[#f1f3f9] group-hover:text-[#a594ff]">
                    {thread.author.displayName}
                  </p>
                  <p className="font-mono text-xs text-[#8e98b5]">
                    @{thread.author.username}
                    {thread.author.minecraftIgn
                      ? ` · IGN: ${thread.author.minecraftIgn}`
                      : ""}
                  </p>
                </div>
              </Link>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant={liked ? "default" : "secondary"}
                  size="sm"
                  disabled={reacting}
                  onClick={handleLike}
                  aria-pressed={liked}
                >
                  <Heart className="h-4 w-4" aria-hidden="true" />
                  <span className="tabular-nums">{likeCount}</span>
                </Button>

                <Button
                  type="button"
                  variant={bookmarked ? "default" : "secondary"}
                  size="sm"
                  disabled={bookmarking}
                  onClick={handleBookmark}
                  aria-pressed={bookmarked}
                >
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                  <span>{bookmarked ? "Saved" : "Save"}</span>
                </Button>

                <Button type="button" variant="secondary" size="sm" onClick={handleShare}>
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>Share</span>
                </Button>

                {currentUserId && !isAuthor && thread.status === "published" ? (
                  <ReportDialog threadId={thread.id} targetLabel="Thread" />
                ) : null}
              </div>
            </div>

            {isAuthor || staffRole ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#242a3f] bg-[#141722] px-4 py-2.5">
                {isAuthor ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {!thread.isLocked && thread.status === "published" ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingThread((prev) => !prev)}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{editingThread ? "Close Editor" : "Edit Thread"}</span>
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={deletingThread}
                      onClick={handleDeleteThread}
                      className="text-[#fca5b1] hover:text-[#fca5b1]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{deletingThread ? "Deleting..." : "Delete"}</span>
                    </Button>
                  </div>
                ) : (
                  <span />
                )}

                {staffRole ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 pr-1 text-xs font-semibold text-[#fcd374]">
                      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                      Staff:
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={moderating}
                      onClick={() =>
                        handleModerateThread(thread.isPinned ? "unpin" : "pin")
                      }
                    >
                      <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{thread.isPinned ? "Unpin" : "Pin"}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={moderating}
                      onClick={() =>
                        handleModerateThread(thread.isLocked ? "unlock" : "lock")
                      }
                    >
                      {thread.isLocked ? (
                        <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{thread.isLocked ? "Unlock" : "Lock"}</span>
                    </Button>
                    {thread.status === "published" ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={moderating}
                        onClick={() => handleModerateThread("hide")}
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
                        onClick={() => handleModerateThread("restore")}
                        className="text-[#34d399]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Restore</span>
                      </Button>
                    )}
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="mt-6">
              {editingThread ? (
                <form onSubmit={handleSaveThreadEdit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-thread-title">Title</Label>
                    <Input
                      id="edit-thread-title"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      maxLength={120}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-thread-category">Category</Label>
                    <Select
                      value={editCategoryId}
                      onValueChange={setEditCategoryId}
                    >
                      <SelectTrigger id="edit-thread-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-thread-content">Content</Label>
                    <Textarea
                      id="edit-thread-content"
                      rows={8}
                      maxLength={10000}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setEditingThread(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={savingThread}>
                      {savingThread ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>
                </form>
              ) : (
                <SafeMarkdown content={thread.content} />
              )}
            </div>
          </article>

          <section aria-labelledby="replies-heading" className="space-y-4">
            <h2
              id="replies-heading"
              className="font-display text-xl font-bold text-[#f1f3f9]"
            >
              Replies ({thread.replyCount})
            </h2>

            <ForumPostTree
              posts={posts}
              threadId={thread.id}
              threadSlug={thread.slug}
              isThreadLocked={thread.isLocked}
              currentUserId={currentUserId}
              staffRole={staffRole}
            />
          </section>

          <section
            aria-labelledby="reply-form-heading"
            className="rounded-xl border border-[#242a3f] bg-[#11131c] p-6 space-y-4"
          >
            <h2
              id="reply-form-heading"
              className="text-lg font-semibold text-[#f1f3f9]"
            >
              Post a Reply
            </h2>

            {thread.isLocked ? (
              <div className="flex items-center gap-2 rounded-lg border border-[#3a425e] bg-[#141722] p-4 text-sm text-[#adb6cf]">
                <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>This discussion is locked by moderators and no longer accepts replies.</span>
              </div>
            ) : !currentUserId ? (
              <div className="flex flex-col gap-3 rounded-lg border border-[#2d3550] bg-[#141722] p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-[#adb6cf]">
                  Log in with your Lunex Community account to join the discussion.
                </p>
                <Link
                  href="/login"
                  className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-md bg-[#6552e8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7563f2]"
                >
                  Log in to Reply
                </Link>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit(onSubmitReply)}
                noValidate
                className="space-y-4"
              >
                <div className="space-y-2">
                  <Label htmlFor="reply-content">Your Reply (Markdown supported)</Label>
                  <Textarea
                    id="reply-content"
                    rows={4}
                    maxLength={4000}
                    placeholder="Share build feedback, coordinates, or troubleshooting steps..."
                    aria-invalid={Boolean(errors.content)}
                    aria-describedby={errors.content ? "reply-error" : undefined}
                    {...register("content")}
                  />
                  {errors.content ? (
                    <p id="reply-error" role="alert" className="text-xs text-[#fca5b1]">
                      {errors.content.message}
                    </p>
                  ) : null}
                </div>

                <div className="flex justify-end">
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Publishing...</span>
                      </>
                    ) : (
                      <span>Post Reply</span>
                    )}
                  </Button>
                </div>
              </form>
            )}
          </section>
        </div>

        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-5">
            <h2 className="text-base font-semibold text-[#f1f3f9]">
              Related Discussions
            </h2>
            {relatedDiscussions.length === 0 ? (
              <p className="mt-3 text-xs text-[#8e98b5]">
                No other active discussions yet.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[#242a3f]">
                {relatedDiscussions.map((rel) => (
                  <li key={rel.id} className="py-3 first:pt-0 last:pb-0">
                    <Link
                      href={`/forum/${rel.slug}`}
                      className="block space-y-1 group"
                    >
                      <p className="text-sm font-medium text-[#f1f3f9] group-hover:text-[#a594ff] line-clamp-2">
                        {rel.title}
                      </p>
                      <p className="text-xs text-[#8e98b5]">
                        {rel.replyCount} replies · {formatDate(rel.lastActivityAt)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
