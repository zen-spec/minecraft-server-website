export type ForumCategorySlug =
  | "general-discussion"
  | "questions-help"
  | "suggestions"
  | "bug-reports"
  | "redstone-farms"
  | "builds-showcase"
  | "team-recruitment";

export type SchematicCategorySlug =
  | "survival-base"
  | "farms"
  | "redstone"
  | "storage-systems"
  | "shops"
  | "medieval-builds"
  | "modern-builds"
  | "spawn-structures"
  | "other";

export type ShowcaseCategorySlug =
  | "survival-builds"
  | "redstone"
  | "farms"
  | "megabases"
  | "decorations"
  | "community-projects";

export type WikiCategorySlug =
  | "getting-started"
  | "server-guide"
  | "economy"
  | "survival-tips"
  | "redstone"
  | "farms"
  | "rules";

export type SchematicFileType = ".schem" | ".schematic" | ".litematic";

export type LeaderboardCategoryId =
  | "most-active"
  | "top-contributors"
  | "most-helpful"
  | "schematic-creators"
  | "popular-showcases";

export interface CategoryDefinition<TSlug extends string = string> {
  slug: TSlug;
  name: string;
  description: string;
  accentTone: "violet" | "blue" | "emerald" | "amber" | "rose" | "slate";
}

export interface ServerEditionInfo {
  label: "Java Edition" | "Bedrock Edition";
  address: string;
  port?: number;
  supportedVersions: string;
  notes: string;
}

export interface ServerStatusData {
  isMockData: true;
  statusLabel: string;
  isOnline: boolean;
  serverName: string;
  region: string;
  primaryAddress: string;
  onlinePlayers: number | null;
  maxPlayers: number | null;
  motd: string;
  editions: ServerEditionInfo[];
  lastSyncedNote: string;
}

export interface CommunityStatItem {
  id: string;
  label: string;
  value: number;
  detail: string;
}

export interface MemberBadge {
  id: string;
  label: string;
  description: string;
  tone: "violet" | "blue" | "emerald" | "amber";
}

export interface MemberActivityItem {
  id: string;
  type: "discussion" | "schematic" | "showcase" | "wiki";
  title: string;
  href: string;
  timestamp: string;
}

export interface MemberProfile {
  username: string;
  displayName: string;
  minecraftIgn: string;
  edition: "Java" | "Bedrock" | "Cross-play";
  role: string;
  joinDate: string;
  bio: string;
  reputation: number;
  avatarColor: string;
  coverTone: string;
  badges: MemberBadge[];
  stats: {
    discussions: number;
    schematics: number;
    showcases: number;
    helpfulAnswers: number;
  };
  recentActivity: MemberActivityItem[];
}

export interface DiscussionReply {
  id: string;
  authorUsername: string;
  createdAt: string;
  content: string;
  likes: number;
  isHelpfulAnswer?: boolean;
}

export interface DiscussionThread {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string[];
  category: ForumCategorySlug;
  authorUsername: string;
  createdAt: string;
  lastActivity: string;
  replyCount: number;
  likeCount: number;
  views: number;
  isPinned?: boolean;
  isTrending?: boolean;
  tags: string[];
  replies: DiscussionReply[];
}

export interface SchematicItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string[];
  category: SchematicCategorySlug;
  authorUsername: string;
  minecraftVersion: string;
  fileType: SchematicFileType;
  fileSizeKb: number;
  dimensions: string;
  blockCount: number;
  downloads: number;
  rating: number;
  ratingCount: number;
  uploadDate: string;
  isFeatured?: boolean;
  previewImage: string;
  galleryImages: string[];
  materialsHighlight: string[];
  tags: string[];
}

export interface ShowcaseComment {
  id: string;
  authorUsername: string;
  createdAt: string;
  text: string;
}

export interface ShowcaseItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: ShowcaseCategorySlug;
  authorUsername: string;
  image: string;
  aspectRatio: "landscape" | "portrait" | "square";
  buildCoords: string;
  minecraftVersion: string;
  likes: number;
  commentCount: number;
  createdAt: string;
  isFeatured?: boolean;
  comments: ShowcaseComment[];
}

export interface WikiSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  tip?: string;
}

export interface WikiArticle {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: WikiCategorySlug;
  authorUsername: string;
  updatedAt: string;
  readingTimeMinutes: number;
  isFeatured?: boolean;
  sections: WikiSection[];
}

export type LeaderboardTimeframe = "all-time" | "this-month" | "this-week";

export interface LeaderboardContributionBreakdown {
  discussions: number;
  helpfulAnswers: number;
  schematicsUploaded: number;
  schematicDownloads: number;
  showcaseLikes: number;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  minecraftIgn: string;
  score: number;
  scoreLabel: string;
  primaryMetric: string;
  secondaryMetric: string;
  badge: string;
  breakdown: LeaderboardContributionBreakdown;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  summary: string;
  date: string;
  tag: string;
  href: string;
}

export interface CommunityActivityEvent {
  id: string;
  title: string;
  schedule: string;
  location: string;
  category: string;
  hostUsername: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  href: string;
  unread: boolean;
  kind: "reply" | "schematic" | "event" | "system";
}
