import "server-only";
import { unstable_cache } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createPublicAnonClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { resolveAuthorizedAvatarUrl } from "@/lib/supabase/storage";
import { buildExcerpt } from "@/features/schematics/utils/formatters";
import { resolveAuthorizedPreviewUrl } from "@/server/dal/schematic-storage";
import { translateSchematicDbError } from "@/server/dal/schematic-errors";
import type { Database } from "@/types/database";
import type {
  PaginatedSchematicsResult,
  SchematicAuthorProfile,
  SchematicCategoryItem,
  SchematicDetail,
  SchematicFileFormat,
  SchematicSortOption,
  SchematicStatus,
  SchematicSummary,
  SchematicVersionItem,
  SchematicVersionStatus,
} from "@/features/schematics/types/schematic";

type CategoryRow = Database["public"]["Tables"]["schematic_categories"]["Row"];

interface JoinedAuthorRow {
  id: string;
  username: string;
  display_name: string;
  minecraft_ign: string | null;
  avatar_path: string | null;
  is_public: boolean;
}

export interface JoinedSchematicRow {
  id: string;
  author_id: string;
  category_id: string;
  title: string;
  slug: string;
  description: string;
  minecraft_version: string;
  file_format: string;
  file_path: string;
  preview_path: string | null;
  file_size: number;
  width: number | null;
  height: number | null;
  length: number | null;
  block_count: number | null;
  status: string;
  rejection_reason: string | null;
  is_featured: boolean;
  download_count: number;
  favorite_count: number;
  created_at: string;
  updated_at: string;
  submitted_at: string | null;
  published_at: string | null;
  deleted_at: string | null;
  category: CategoryRow | null;
  author: JoinedAuthorRow | null;
}

const SCHEMATIC_SELECT =
  "id, author_id, category_id, title, slug, description, minecraft_version, file_format, file_path, preview_path, file_size, width, height, length, block_count, status, rejection_reason, is_featured, download_count, favorite_count, created_at, updated_at, submitted_at, published_at, deleted_at, category:schematic_categories!schematics_category_id_fkey(id, name, slug, description, icon, display_order, is_active, created_at, updated_at), author:profiles!schematics_author_id_fkey(id, username, display_name, minecraft_ign, avatar_path, is_public)" as const;

export function mapSchematicCategoryRow(row: CategoryRow): SchematicCategoryItem {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    icon: row.icon,
    displayOrder: row.display_order,
    isActive: row.is_active,
  };
}

async function mapAuthor(
  authorId: string,
  author: JoinedAuthorRow | null,
  viewerUserId: string | null
): Promise<SchematicAuthorProfile> {
  if (!author) {
    return {
      id: authorId,
      username: "builder",
      displayName: "Community Builder",
      minecraftIgn: null,
      avatarUrl: null,
    };
  }

  const avatarUrl = await resolveAuthorizedAvatarUrl(
    {
      id: author.id,
      avatarPath: author.avatar_path,
      isPublic: author.is_public,
    },
    viewerUserId
  );

  return {
    id: author.id,
    username: author.username,
    displayName: author.display_name,
    minecraftIgn: author.minecraft_ign,
    avatarUrl,
  };
}

export async function mapSchematicSummary(
  row: JoinedSchematicRow,
  options: {
    viewerUserId: string | null;
    isStaff: boolean;
    favoritedSet: Set<string>;
  }
): Promise<SchematicSummary> {
  const [author, previewUrl] = await Promise.all([
    mapAuthor(row.author_id, row.author, options.viewerUserId),
    resolveAuthorizedPreviewUrl({
      authorId: row.author_id,
      previewPath: row.preview_path,
      status: row.status,
      deletedAt: row.deleted_at,
      viewerUserId: options.viewerUserId,
      isStaff: options.isStaff,
    }),
  ]);

  const category: SchematicCategoryItem = row.category
    ? mapSchematicCategoryRow(row.category)
    : {
        id: row.category_id,
        name: "General",
        slug: "other",
        description: null,
        icon: "layers",
        displayOrder: 99,
        isActive: true,
      };

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: buildExcerpt(row.description, 150),
    category,
    author,
    minecraftVersion: row.minecraft_version,
    fileFormat: row.file_format as SchematicFileFormat,
    fileSize: row.file_size,
    width: row.width,
    height: row.height,
    length: row.length,
    blockCount: row.block_count,
    status: row.status as SchematicStatus,
    rejectionReason: row.rejection_reason,
    isFeatured: row.is_featured,
    downloadCount: row.download_count,
    favoriteCount: row.favorite_count,
    previewUrl,
    viewerHasFavorited: options.favoritedSet.has(row.id),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
  };
}

async function fetchActiveSchematicCategoriesPublic(): Promise<
  SchematicCategoryItem[]
> {
  if (!isSupabaseConfigured()) return [];

  const supabase = createPublicAnonClient();
  const { data, error, status } = await supabase
    .from("schematic_categories")
    .select(
      "id, name, slug, description, icon, display_order, is_active, created_at, updated_at"
    )
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  if (error) {
    translateSchematicDbError(error, "list_schematic_categories", status);
  }

  return (data ?? []).map(mapSchematicCategoryRow);
}

const getCachedActiveSchematicCategories = unstable_cache(
  fetchActiveSchematicCategoriesPublic,
  ["schematic-active-categories-v1"],
  {
    revalidate: 300,
    tags: ["schematic-categories"],
  }
);

export async function listSchematicCategoriesDal(options?: {
  includeInactive?: boolean;
}): Promise<SchematicCategoryItem[]> {
  if (!isSupabaseConfigured()) return [];

  if (!options?.includeInactive) {
    try {
      return await getCachedActiveSchematicCategories();
    } catch (err) {
      if (
        err instanceof Error &&
        err.message.includes("incrementalCache missing")
      ) {
        return fetchActiveSchematicCategoriesPublic();
      }
      throw err;
    }
  }

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("schematic_categories")
    .select(
      "id, name, slug, description, icon, display_order, is_active, created_at, updated_at"
    )
    .order("display_order", { ascending: true });

  if (error) {
    translateSchematicDbError(error, "list_schematic_categories", status);
  }

  return (data ?? []).map(mapSchematicCategoryRow);
}

export async function getSchematicCategoryBySlugDal(
  slug: string
): Promise<SchematicCategoryItem | null> {
  if (!isSupabaseConfigured()) return null;

  const normalized = slug.trim().toLowerCase();
  const active = await listSchematicCategoriesDal({ includeInactive: false });
  const hit = active.find((c) => c.slug === normalized);
  if (hit) return hit;

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("schematic_categories")
    .select(
      "id, name, slug, description, icon, display_order, is_active, created_at, updated_at"
    )
    .eq("slug", normalized)
    .maybeSingle();

  if (error) {
    translateSchematicDbError(error, "get_schematic_category_by_slug", status);
  }

  return data ? mapSchematicCategoryRow(data) : null;
}

export async function listSchematicsDal(params: {
  search?: string;
  categoryId?: string;
  version?: string;
  fileFormat?: string;
  sort?: SchematicSortOption;
  page?: number;
  pageSize?: number;
  viewerUserId?: string | null;
  isStaff?: boolean;
}): Promise<PaginatedSchematicsResult> {
  const pageSize = Math.min(Math.max(params.pageSize ?? 9, 1), 24);
  const page = Math.max(params.page ?? 1, 1);

  if (!isSupabaseConfigured()) {
    return {
      items: [],
      featured: [],
      totalCount: 0,
      page,
      pageSize,
      totalPages: 1,
    };
  }

  const supabase = await createClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("schematics")
    .select(SCHEMATIC_SELECT, { count: "exact" })
    .eq("status", "approved")
    .is("deleted_at", null);

  if (params.categoryId) {
    query = query.eq("category_id", params.categoryId);
  }

  if (params.version && params.version !== "all") {
    query = query.eq("minecraft_version", params.version);
  }

  if (params.fileFormat && params.fileFormat !== "all") {
    query = query.eq("file_format", params.fileFormat);
  }

  const searchClean = params.search?.trim();
  if (searchClean) {
    query = query.textSearch("search_tsv", searchClean, {
      type: "websearch",
      config: "english",
    });
  }

  if (params.sort === "most-downloaded") {
    query = query
      .order("download_count", { ascending: false })
      .order("id", { ascending: false });
  } else if (params.sort === "most-favorited") {
    query = query
      .order("favorite_count", { ascending: false })
      .order("id", { ascending: false });
  } else if (params.sort === "featured") {
    query = query
      .order("is_featured", { ascending: false })
      .order("published_at", { ascending: false })
      .order("id", { ascending: false });
  } else {
    query = query
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("id", { ascending: false });
  }

  const isUnfiltered =
    !searchClean &&
    !params.categoryId &&
    (!params.version || params.version === "all") &&
    (!params.fileFormat || params.fileFormat === "all") &&
    page === 1;

  const [mainRes, featuredRes] = await Promise.all([
    query.range(from, to),
    isUnfiltered
      ? supabase
          .from("schematics")
          .select(SCHEMATIC_SELECT)
          .eq("status", "approved")
          .eq("is_featured", true)
          .is("deleted_at", null)
          .order("published_at", { ascending: false })
          .limit(3)
      : Promise.resolve({ data: null }),
  ]);

  if (mainRes.error) {
    translateSchematicDbError(mainRes.error, "list_schematics", mainRes.status);
  }

  const data = mainRes.data;
  const count = mainRes.count;
  const featuredRows = (featuredRes.data ?? []) as unknown as JoinedSchematicRow[];

  const rows = (data ?? []) as unknown as JoinedSchematicRow[];
  const allIds = Array.from(
    new Set([...rows.map((r) => r.id), ...featuredRows.map((r) => r.id)])
  );

  const favoritedSet = new Set<string>();
  if (params.viewerUserId && allIds.length > 0) {
    const { data: favs } = await supabase
      .from("schematic_favorites")
      .select("schematic_id")
      .eq("user_id", params.viewerUserId)
      .in("schematic_id", allIds);
    (favs ?? []).forEach((f) => favoritedSet.add(f.schematic_id));
  }

  const mapOptions = {
    viewerUserId: params.viewerUserId ?? null,
    isStaff: Boolean(params.isStaff),
    favoritedSet,
  };

  const [items, featured] = await Promise.all([
    Promise.all(rows.map((row) => mapSchematicSummary(row, mapOptions))),
    Promise.all(featuredRows.map((row) => mapSchematicSummary(row, mapOptions))),
  ]);

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return {
    items,
    featured,
    totalCount,
    page,
    pageSize,
    totalPages,
  };
}

export async function getSchematicBySlugDal(params: {
  slug: string;
  viewerUserId: string | null;
  isStaff: boolean;
}): Promise<SchematicDetail | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("schematics")
    .select(SCHEMATIC_SELECT)
    .eq("slug", params.slug)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) {
    translateSchematicDbError(error, "get_schematic_by_slug", status);
  }
  if (!data) return null;

  const row = data as unknown as JoinedSchematicRow;
  const [favRes, versionRes] = await Promise.all([
    params.viewerUserId
      ? supabase
          .from("schematic_favorites")
          .select("schematic_id")
          .eq("user_id", params.viewerUserId)
          .eq("schematic_id", row.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("schematic_versions")
      .select(
        "id, schematic_id, version_label, file_format, file_size, changelog, status, rejection_reason, created_at"
      )
      .eq("schematic_id", row.id)
      .order("created_at", { ascending: false }),
  ]);

  const favoritedSet = new Set<string>();
  if (favRes.data) favoritedSet.add(row.id);
  const versionRows = versionRes.data;

  const summary = await mapSchematicSummary(row, {
    viewerUserId: params.viewerUserId,
    isStaff: params.isStaff,
    favoritedSet,
  });

  const versions: SchematicVersionItem[] = (versionRows ?? []).map((v) => ({
    id: v.id,
    schematicId: v.schematic_id,
    versionLabel: v.version_label,
    fileFormat: v.file_format as SchematicFileFormat,
    fileSize: v.file_size,
    changelog: v.changelog,
    status: v.status as SchematicVersionStatus,
    rejectionReason: v.rejection_reason,
    createdAt: v.created_at,
  }));

  return {
    ...summary,
    description: row.description,
    filePath: row.file_path,
    previewPath: row.preview_path,
    versions,
  };
}

export async function getSchematicOwnershipDal(schematicId: string): Promise<{
  id: string;
  slug: string;
  authorId: string;
  status: string;
  filePath: string;
  fileFormat: string;
  previewPath: string | null;
  deletedAt: string | null;
} | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("schematics")
    .select(
      "id, slug, author_id, status, file_path, file_format, preview_path, deleted_at"
    )
    .eq("id", schematicId)
    .maybeSingle();

  if (error) {
    translateSchematicDbError(error, "get_schematic_ownership", status);
  }
  if (!data) return null;

  return {
    id: data.id,
    slug: data.slug,
    authorId: data.author_id,
    status: data.status,
    filePath: data.file_path,
    fileFormat: data.file_format,
    previewPath: data.preview_path,
    deletedAt: data.deleted_at,
  };
}

export async function listRelatedSchematicsDal(
  excludeId: string,
  categoryId: string,
  viewerUserId: string | null,
  limit = 3
): Promise<SchematicSummary[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("schematics")
    .select(SCHEMATIC_SELECT)
    .eq("status", "approved")
    .is("deleted_at", null)
    .neq("id", excludeId)
    .order("published_at", { ascending: false })
    .limit(limit);

  if (error) {
    translateSchematicDbError(error, "list_related_schematics", status);
  }

  const rows = (data ?? []) as unknown as JoinedSchematicRow[];
  const sorted = [...rows].sort((a, b) => {
    const aMatch = a.category_id === categoryId ? 1 : 0;
    const bMatch = b.category_id === categoryId ? 1 : 0;
    return bMatch - aMatch;
  });

  return Promise.all(
    sorted.map((r) =>
      mapSchematicSummary(r, {
        viewerUserId,
        isStaff: false,
        favoritedSet: new Set(),
      })
    )
  );
}

export async function insertSchematicReservationDal(input: {
  id: string;
  authorId: string;
  categoryId: string;
  title: string;
  slug: string;
  description: string;
  minecraftVersion: string;
  fileFormat: SchematicFileFormat;
  filePath: string;
  previewPath: string | null;
  width: number | null;
  height: number | null;
  length: number | null;
  blockCount: number | null;
  status: "draft" | "pending_upload";
}): Promise<{ id: string; slug: string }> {
  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("schematics")
    .insert({
      id: input.id,
      author_id: input.authorId,
      category_id: input.categoryId,
      title: input.title,
      slug: input.slug,
      description: input.description,
      minecraft_version: input.minecraftVersion,
      file_format: input.fileFormat,
      file_path: input.filePath,
      preview_path: input.previewPath,
      file_size: 0,
      width: input.width,
      height: input.height,
      length: input.length,
      block_count: input.blockCount,
      status: input.status,
    })
    .select("id, slug")
    .single();

  if (error || !data) {
    translateSchematicDbError(
      error ?? { message: "Insert failed" },
      "insert_schematic_reservation",
      status
    );
  }

  return data;
}

export async function finalizeSchematicUploadRpc(params: {
  schematicId: string;
  verifiedSize: number;
}): Promise<Database["public"]["Tables"]["schematics"]["Row"]> {
  const supabase = await createClient();
  const { data, error, status } = await supabase.rpc("finalize_schematic_upload", {
    p_schematic_id: params.schematicId,
    p_verified_size: params.verifiedSize,
  });

  if (error || !data) {
    translateSchematicDbError(
      error ?? { message: "Finalize failed" },
      "finalize_schematic_upload",
      status
    );
  }

  return data;
}

export async function updateOwnSchematicSubmissionRpc(input: {
  schematicId: string;
  categoryId: string;
  title: string;
  description: string;
  minecraftVersion: string;
  width: number | null;
  height: number | null;
  length: number | null;
  blockCount: number | null;
  previewPath?: string | null;
  targetStatus?: "draft" | "pending_review" | null;
}): Promise<Database["public"]["Tables"]["schematics"]["Row"]> {
  const supabase = await createClient();
  const { data, error, status } = await supabase.rpc(
    "update_own_schematic_submission",
    {
      p_schematic_id: input.schematicId,
      p_category_id: input.categoryId,
      p_title: input.title,
      p_description: input.description,
      p_minecraft_version: input.minecraftVersion,
      p_width: input.width,
      p_height: input.height,
      p_length: input.length,
      p_block_count: input.blockCount,
      p_preview_path: input.previewPath ?? null,
      p_target_status: input.targetStatus ?? null,
    }
  );

  if (error || !data) {
    translateSchematicDbError(
      error ?? { message: "Update failed" },
      "update_own_schematic_submission",
      status
    );
  }

  return data;
}

export async function softDeleteSchematicRpc(
  schematicId: string
): Promise<boolean> {
  const supabase = await createClient();
  const { data, error, status } = await supabase.rpc("soft_delete_schematic", {
    p_schematic_id: schematicId,
  });

  if (error) {
    translateSchematicDbError(error, "soft_delete_schematic", status);
  }

  return Boolean(data);
}

export async function listMemberUploadsDal(
  authorId: string
): Promise<SchematicSummary[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("schematics")
    .select(SCHEMATIC_SELECT)
    .eq("author_id", authorId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    translateSchematicDbError(error, "list_member_uploads", status);
  }

  const rows = (data ?? []) as unknown as JoinedSchematicRow[];
  return Promise.all(
    rows.map((r) =>
      mapSchematicSummary(r, {
        viewerUserId: authorId,
        isStaff: false,
        favoritedSet: new Set(),
      })
    )
  );
}
