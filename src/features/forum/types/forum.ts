export type ForumContentStatus = "published" | "hidden" | "pending" | "removed";
export type ForumSortOption = "latest" | "popular" | "most-replied";
export type ForumReportStatus = "pending" | "reviewed" | "dismissed" | "action_taken";
export type ForumThreadModerationAction =
  | "hide"
  | "restore"
  | "remove"
  | "lock"
  | "unlock"
  | "pin"
  | "unpin";
export type ForumPostModerationAction = "hide" | "restore" | "remove";

export interface ForumCategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface ForumAuthorSummary {
  id: string;
  username: string;
  displayName: string;
  minecraftIgn: string | null;
  avatarUrl: string | null;
}

export interface ForumThreadSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  status: ForumContentStatus;
  isPinned: boolean;
  isLocked: boolean;
  viewCount: number;
  replyCount: number;
  reactionCount: number;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
  category: ForumCategoryItem;
  author: ForumAuthorSummary;
}

export interface ForumThreadDetail extends ForumThreadSummary {
  content: string;
  viewerHasLiked: boolean;
  viewerHasBookmarked: boolean;
}

export interface ForumPostItem {
  id: string;
  threadId: string;
  parentId: string | null;
  depth: number;
  content: string;
  status: ForumContentStatus;
  reactionCount: number;
  viewerHasLiked: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  author: ForumAuthorSummary;
  replies: ForumPostItem[];
}

export interface PaginatedThreadsResult {
  items: ForumThreadSummary[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ForumReportItem {
  id: string;
  reason: string;
  description: string | null;
  status: ForumReportStatus;
  createdAt: string;
  reviewedAt: string | null;
  reporterUsername: string | null;
  threadId: string | null;
  threadSlug: string | null;
  threadTitle: string | null;
  postId: string | null;
  postExcerpt: string | null;
}

export interface ForumModerationLogItem {
  id: string;
  moderatorUsername: string | null;
  action: string;
  targetType: "thread" | "post" | "report" | "category";
  targetId: string;
  reason: string | null;
  createdAt: string;
}
