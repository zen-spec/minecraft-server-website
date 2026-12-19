import "server-only";
import { cache } from "react";
import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { hasMinimumStaffRole, roleToStaffRole } from "@/lib/security/permissions";
import { findProfileByUserId } from "@/server/dal/profiles";
import { getCurrentUserRole } from "@/server/dal/roles";
import type {
  AuthenticatedUser,
  StaffMembershipInfo,
  StaffRole,
} from "@/types/auth";
import type { MemberProfileRecord } from "@/types/profile";

export class AuthorizationError extends Error {
  public readonly status: 401 | 403 | 404;

  constructor(message: string, status: 401 | 403 | 404) {
    super(message);
    this.name = "AuthorizationError";
    this.status = status;
  }
}

export function mapSupabaseUser(user: User): AuthenticatedUser {
  const metaName =
    typeof user.user_metadata?.display_name === "string"
      ? user.user_metadata.display_name
      : typeof user.user_metadata?.username === "string"
        ? user.user_metadata.username
        : "";

  return {
    id: user.id,
    email: user.email ?? "",
    name: metaName || user.email?.split("@")[0] || "Member",
    emailVerified: Boolean(user.email_confirmed_at),
    createdAt: user.created_at,
  };
}

export async function fetchVerifiedSupabaseUserSafely(
  getClient: () => Promise<{
    auth: {
      getUser: () => Promise<{ data: { user: User | null }; error: unknown }>;
    };
  } | null>
): Promise<AuthenticatedUser | null> {
  try {
    const client = await getClient();
    if (!client) {
      return null;
    }
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) {
      return null;
    }
    return mapSupabaseUser(data.user);
  } catch {
    return null;
  }
}

export const getCurrentUser = cache(
  async function getCurrentUser(): Promise<AuthenticatedUser | null> {
    if (!isSupabaseConfigured()) {
      return null;
    }

    return fetchVerifiedSupabaseUserSafely(async () => createClient());
  }
);

export async function requireUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthorizationError("Authentication is required.", 401);
  }
  return user;
}

export const getStaffMembership = cache(
  async function getStaffMembership(
    userId?: string
  ): Promise<StaffMembershipInfo> {
    const resolvedUserId = userId ?? (await getCurrentUser())?.id;

    if (!resolvedUserId) {
      return {
        isStaff: false,
        role: "member",
        highestRole: null,
      };
    }

    const role = await getCurrentUserRole(resolvedUserId);
    const highestRole = roleToStaffRole(role);

    return {
      isStaff: Boolean(highestRole),
      role,
      highestRole,
    };
  }
);

export function assertStaffAuthorization(
  staff: StaffMembershipInfo,
  minimumRole: StaffRole = "moderator"
): StaffMembershipInfo {
  if (!staff.isStaff || !hasMinimumStaffRole(staff.highestRole, minimumRole)) {
    throw new AuthorizationError(
      "Staff privileges are required for this action.",
      403
    );
  }
  return staff;
}

export function assertProfileOwnership(
  userId: string,
  profile: MemberProfileRecord | null,
  targetProfileId?: string
): MemberProfileRecord {
  if (!profile) {
    throw new AuthorizationError("Member profile was not found.", 404);
  }

  if (targetProfileId && targetProfileId !== profile.id) {
    throw new AuthorizationError(
      "You do not have permission to modify another member's profile.",
      403
    );
  }

  if (profile.id !== userId) {
    throw new AuthorizationError("Profile ownership verification failed.", 403);
  }

  return profile;
}

export async function requireStaff(
  minimumRole: StaffRole = "moderator"
): Promise<{ user: AuthenticatedUser; staff: StaffMembershipInfo }> {
  const user = await requireUser();
  const staff = assertStaffAuthorization(
    await getStaffMembership(user.id),
    minimumRole
  );

  return { user, staff };
}

export async function requireOwner(): Promise<{
  user: AuthenticatedUser;
  staff: StaffMembershipInfo;
}> {
  return requireStaff("owner");
}

export async function requireProfileOwnership(
  targetProfileId?: string
): Promise<{ user: AuthenticatedUser; profile: MemberProfileRecord }> {
  const user = await requireUser();
  const profile = assertProfileOwnership(
    user.id,
    await findProfileByUserId(user.id),
    targetProfileId
  );

  return { user, profile };
}
