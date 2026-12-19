import "server-only";
import { cache } from "react";
import { getCurrentUser } from "@/lib/security/authorization";
import {
  getCurrentMemberProfile,
  getPublicProfileByUsername,
} from "@/features/profiles/services/profile-service";
import type {
  PrivateMemberProfile,
  PublicMemberProfile,
} from "@/types/profile";

export const loadCurrentMemberContext = cache(
  async function loadCurrentMemberContext(): Promise<{
    user: Awaited<ReturnType<typeof getCurrentUser>>;
    profile: PrivateMemberProfile | null;
    profileError: string | null;
  }> {
    const user = await getCurrentUser();
    if (!user) {
      return { user: null, profile: null, profileError: null };
    }

    try {
      const profile = await getCurrentMemberProfile();
      return { user, profile, profileError: null };
    } catch (err) {
      return {
        user,
        profile: null,
        profileError:
          err instanceof Error
            ? err.message
            : "Unable to load your profile right now.",
      };
    }
  }
);

export const loadPublicProfile = cache(async function loadPublicProfile(
  username: string
): Promise<PublicMemberProfile | null> {
  try {
    return await getPublicProfileByUsername(username);
  } catch {
    return null;
  }
});
