import type { AppRole, AuthenticatedUser, StaffRole } from "@/types/auth";
import type {
  MemberProfileRecord,
  PrivateMemberProfile,
  PublicMemberProfile,
} from "@/types/profile";

export const STAFF_ROLE_HIERARCHY: Record<StaffRole, number> = {
  moderator: 1,
  admin: 2,
  owner: 3,
};

export const FORBIDDEN_PROFILE_FIELDS = [
  "role",
  "staffRole",
  "staff_role",
  "userRole",
  "user_role",
  "isAdmin",
  "is_admin",
  "isModerator",
  "is_moderator",
  "privileges",
  "permissions",
  "reputation",
  "suspended",
  "isSuspended",
  "userId",
  "user_id",
  "id",
] as const;

export function roleToStaffRole(role: AppRole | string | null): StaffRole | null {
  if (!role) return null;
  const normalized = role.trim().toLowerCase();
  if (normalized === "owner") return "owner";
  if (normalized === "admin") return "admin";
  if (normalized === "moderator") return "moderator";
  return null;
}

export function hasMinimumStaffRole(
  actualRole: StaffRole | null,
  requiredRole: StaffRole
): boolean {
  if (!actualRole) return false;
  return STAFF_ROLE_HIERARCHY[actualRole] >= STAFF_ROLE_HIERARCHY[requiredRole];
}

export function toPublicProfile(
  profile: MemberProfileRecord,
  avatarUrl: string | null = null
): PublicMemberProfile | null {
  if (!profile.isPublic) {
    return null;
  }

  return {
    id: profile.id,
    username: profile.username,
    displayName: profile.displayName,
    minecraftIgn: profile.minecraftIgn,
    bio: profile.bio,
    avatarPath: profile.avatarPath,
    avatarUrl,
    isPublic: profile.isPublic,
    createdAt: profile.createdAt,
  };
}

export function toPrivateProfile(
  profile: MemberProfileRecord,
  user: AuthenticatedUser,
  staffRole: StaffRole | null,
  avatarUrl: string | null = null
): PrivateMemberProfile {
  return {
    ...profile,
    email: user.email,
    emailVerified: user.emailVerified,
    avatarUrl,
    staffRole,
  };
}
