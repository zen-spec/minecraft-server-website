import "server-only";
import { cache } from "react";
import { getCurrentUser, getStaffMembership } from "@/lib/security/authorization";
import {
  getSchematicBySlug,
  listMemberFavorites,
  listMemberUploads,
  listModerationQueueData,
  listRelatedSchematics,
  listSchematicCategories,
  listSchematics,
} from "@/features/schematics/services/schematic-service";
import type { SchematicSortOption } from "@/features/schematics/types/schematic";

export async function loadSchematicLibraryData(params: {
  search?: string;
  categorySlug?: string;
  version?: string;
  fileFormat?: string;
  sort?: SchematicSortOption;
  page?: number;
}) {
  const [categories, result, currentUser] = await Promise.all([
    listSchematicCategories(),
    listSchematics({
      search: params.search,
      categorySlug: params.categorySlug,
      version: params.version,
      fileFormat: params.fileFormat,
      sort: params.sort,
      page: params.page,
      pageSize: 9,
    }),
    getCurrentUser(),
  ]);

  const staff = currentUser ? await getStaffMembership(currentUser.id) : null;

  return {
    categories,
    result,
    isAuthenticated: Boolean(currentUser),
    isStaff: Boolean(staff?.isStaff),
  };
}

export async function loadSchematicUploadData() {
  const [categories, user] = await Promise.all([
    listSchematicCategories(),
    getCurrentUser(),
  ]);
  return { categories, user };
}

export const loadSchematicDetailData = cache(
  async function loadSchematicDetailData(slug: string) {
    const schematic = await getSchematicBySlug(slug);
    if (!schematic) return null;

    const [related, categories, currentUser] = await Promise.all([
      listRelatedSchematics(schematic.id, schematic.category.id, 3),
      listSchematicCategories(),
      getCurrentUser(),
    ]);

    const staff = currentUser ? await getStaffMembership(currentUser.id) : null;

    return {
      schematic,
      related,
      categories,
      currentUser,
      staffRole: staff?.highestRole ?? null,
    };
  }
);

export async function loadSchematicModerationData() {
  const [user, categories] = await Promise.all([
    getCurrentUser(),
    listSchematicCategories({ includeInactive: true }),
  ]);

  if (!user) {
    return { authorized: false as const, staffRole: null };
  }

  const staff = await getStaffMembership(user.id);
  if (!staff.isStaff || !staff.highestRole) {
    return { authorized: false as const, staffRole: null };
  }

  const queue = await listModerationQueueData();

  return {
    authorized: true as const,
    staffRole: staff.highestRole,
    categories,
    ...queue,
  };
}

export const loadDashboardSchematicsData = cache(
  async function loadDashboardSchematicsData() {
    const [uploads, favorites] = await Promise.all([
      listMemberUploads().catch(() => []),
      listMemberFavorites().catch(() => []),
    ]);

    return { uploads, favorites };
  }
);
