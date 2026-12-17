export type SchematicFileFormat = ".schem" | ".schematic" | ".litematic";

export type SchematicStatus =
  | "draft"
  | "pending_upload"
  | "pending_review"
  | "approved"
  | "rejected"
  | "hidden"
  | "deleted";

export type SchematicVersionStatus =
  | "pending_upload"
  | "pending_review"
  | "approved"
  | "rejected";

export type SchematicSortOption =
  | "latest"
  | "most-downloaded"
  | "most-favorited"
  | "featured";

export type SchematicModerationAction =
  | "approve"
  | "reject"
  | "hide"
  | "restore"
  | "feature"
  | "unfeature";

export type SchematicReportStatus =
  | "pending"
  | "reviewed"
  | "dismissed"
  | "action_taken";

export interface SchematicAuthorProfile {
  id: string;
  username: string;
  displayName: string;
  minecraftIgn: string | null;
  avatarUrl: string | null;
}

export interface SchematicCategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string;
  displayOrder: number;
  isActive: boolean;
}

export interface SchematicSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: SchematicCategoryItem;
  author: SchematicAuthorProfile;
  minecraftVersion: string;
  fileFormat: SchematicFileFormat;
  fileSize: number;
  width: number | null;
  height: number | null;
  length: number | null;
  blockCount: number | null;
  status: SchematicStatus;
  rejectionReason: string | null;
  isFeatured: boolean;
  downloadCount: number;
  favoriteCount: number;
  previewUrl: string | null;
  viewerHasFavorited: boolean;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface SchematicVersionItem {
  id: string;
  schematicId: string;
  versionLabel: string;
  fileFormat: SchematicFileFormat;
  fileSize: number;
  changelog: string | null;
  status: SchematicVersionStatus;
  rejectionReason: string | null;
  createdAt: string;
}

export interface SchematicDetail extends SchematicSummary {
  description: string;
  filePath: string;
  previewPath: string | null;
  versions: SchematicVersionItem[];
}

export interface PaginatedSchematicsResult {
  items: SchematicSummary[];
  featured: SchematicSummary[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface UploadReservationResult {
  schematicId: string;
  slug: string;
  filePath: string;
  previewPath: string | null;
  maxSchematicBytes: number;
  maxPreviewBytes: number;
}

export interface VersionReservationResult {
  versionId: string;
  schematicId: string;
  filePath: string;
  maxSchematicBytes: number;
}

export interface SchematicReportItem {
  id: string;
  schematicId: string;
  schematicTitle: string;
  schematicSlug: string;
  schematicStatus: string;
  reporterId: string;
  reporterUsername: string;
  reason: string;
  description: string | null;
  status: SchematicReportStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface SchematicModerationLogItem {
  id: string;
  schematicId: string;
  schematicTitle: string;
  schematicSlug: string;
  moderatorId: string;
  moderatorUsername: string;
  action: string;
  reason: string | null;
  createdAt: string;
}
