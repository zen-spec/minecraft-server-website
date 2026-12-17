import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { resolveAuthorizedAvatarUrl } from "@/lib/supabase/storage";
import {
  AuthorizationError,
  getCurrentUser,
  getStaffMembership,
  requireProfileOwnership,
  requireUser,
} from "@/lib/security/authorization";
import { toPrivateProfile, toPublicProfile } from "@/lib/security/permissions";
import { normalizeUsername } from "@/lib/security/validation";
import {
  checkUsernameAvailableInDb,
  findProfileByUserId,
  findProfileByUsernameNormalized,
  ProfileRepositoryError,
  updateProfileRow,
} from "@/server/dal/profiles";
import type { AuthenticatedUser, StaffMembershipInfo } from "@/types/auth";
import type {
  MemberProfileRecord,
  PrivateMemberProfile,
  ProfileUpdatePayload,
  PublicMemberProfile,
} from "@/types/profile";

export interface ProfileServiceDeps {
  isConfigured: () => boolean;
  getCurrentUser: () => Promise<AuthenticatedUser | null>;
  requireUser: () => Promise<AuthenticatedUser>;
  requireProfileOwnership: (
    targetId?: string
  ) => Promise<{ user: AuthenticatedUser; profile: MemberProfileRecord }>;
  getStaffMembership: (userId?: string) => Promise<StaffMembershipInfo>;
  findProfileByUserId: (userId: string) => Promise<MemberProfileRecord | null>;
  findProfileByUsernameNormalized: (
    normalized: string
  ) => Promise<MemberProfileRecord | null>;
  checkUsernameAvailableInDb: (username: string) => Promise<boolean>;
  updateProfileRow: typeof updateProfileRow;
  resolveAvatarUrl: (
    profile: { id: string; avatarPath: string | null; isPublic: boolean },
    viewerUserId: string | null
  ) => Promise<string | null>;
}

export function createProfileService(deps: ProfileServiceDeps) {
  async function getCurrentMemberProfile(): Promise<PrivateMemberProfile | null> {
    const user = await deps.requireUser();
    if (!deps.isConfigured()) {
      return null;
    }

    const profile = await deps.findProfileByUserId(user.id);
    if (!profile) {
      return null;
    }

    const [staff, avatarUrl] = await Promise.all([
      deps.getStaffMembership(user.id),
      deps.resolveAvatarUrl(profile, user.id),
    ]);
    return toPrivateProfile(profile, user, staff.highestRole, avatarUrl);
  }

  async function getPublicProfileByUsername(
    username: string
  ): Promise<PublicMemberProfile | null> {
    if (!deps.isConfigured()) {
      return null;
    }

    const normalized = normalizeUsername(username);
    if (!normalized) {
      return null;
    }

    const profile = await deps.findProfileByUsernameNormalized(normalized);
    if (!profile || !profile.isPublic) {
      return null;
    }

    const viewer = await deps.getCurrentUser();
    const avatarUrl = await deps.resolveAvatarUrl(profile, viewer?.id ?? null);
    return toPublicProfile(profile, avatarUrl);
  }

  async function updateOwnMemberProfile(
    payload: ProfileUpdatePayload
  ): Promise<PrivateMemberProfile> {
    const { user, profile } = await deps.requireProfileOwnership();

    const cleanUsername = payload.username.trim();
    const normalized = normalizeUsername(cleanUsername);

    if (normalized !== profile.usernameNormalized) {
      const available = await deps.checkUsernameAvailableInDb(cleanUsername);
      if (!available) {
        throw new ProfileRepositoryError(
          "This username is already taken by another member.",
          "DUPLICATE_USERNAME"
        );
      }
    }

    const cleanAvatarPath = payload.avatarPath?.trim() || null;
    if (cleanAvatarPath && !cleanAvatarPath.startsWith(`${user.id}/`)) {
      throw new AuthorizationError(
        "Avatar path must belong to your own member folder.",
        403
      );
    }

    const updated = await deps.updateProfileRow(user.id, {
      username: cleanUsername,
      displayName: payload.displayName.trim(),
      minecraftIgn: payload.minecraftIgn?.trim() || null,
      bio: payload.bio?.trim() || null,
      avatarPath: cleanAvatarPath,
      isPublic: payload.isPublic,
    });

    const [staff, avatarUrl] = await Promise.all([
      deps.getStaffMembership(user.id),
      deps.resolveAvatarUrl(updated, user.id),
    ]);
    return toPrivateProfile(updated, user, staff.highestRole, avatarUrl);
  }

  return {
    getCurrentMemberProfile,
    getPublicProfileByUsername,
    updateOwnMemberProfile,
  };
}

const defaultProfileService = createProfileService({
  isConfigured: isSupabaseConfigured,
  getCurrentUser,
  requireUser,
  requireProfileOwnership,
  getStaffMembership,
  findProfileByUserId,
  findProfileByUsernameNormalized,
  checkUsernameAvailableInDb,
  updateProfileRow,
  resolveAvatarUrl: resolveAuthorizedAvatarUrl,
});

export const getCurrentMemberProfile =
  defaultProfileService.getCurrentMemberProfile;
export const getPublicProfileByUsername =
  defaultProfileService.getPublicProfileByUsername;
export const updateOwnMemberProfile =
  defaultProfileService.updateOwnMemberProfile;
