import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, hasSupabaseSecretKey } from "@/lib/supabase/admin";

export const AVATAR_SIGNED_URL_TTL_SECONDS = 300;
const AVATAR_PATH_REGEX = /^[0-9a-fA-F-]{36}\/[a-zA-Z0-9._-]+$/;

export function isValidUserAvatarPath(
  ownerUserId: string,
  avatarPath: string | null
): avatarPath is string {
  if (!avatarPath) return false;
  const clean = avatarPath.trim();
  if (!AVATAR_PATH_REGEX.test(clean) || clean.includes("..")) {
    return false;
  }
  return clean.startsWith(`${ownerUserId}/`);
}

export interface AvatarSignerDeps {
  isConfigured: () => boolean;
  hasSecretKey: () => boolean;
  signWithAdmin: (path: string, expiresInSeconds: number) => Promise<string | null>;
  signWithOwnerSession: (
    path: string,
    expiresInSeconds: number
  ) => Promise<string | null>;
}

export function createAvatarSignedUrlResolver(deps: AvatarSignerDeps) {
  return async function resolveAuthorizedAvatarUrl(
    profile: { id: string; avatarPath: string | null; isPublic: boolean },
    viewerUserId: string | null
  ): Promise<string | null> {
    if (!deps.isConfigured() || !isValidUserAvatarPath(profile.id, profile.avatarPath)) {
      return null;
    }

    const isOwner = Boolean(viewerUserId && viewerUserId === profile.id);

    // Private profile avatars are strictly withheld from non-owners.
    if (!profile.isPublic && !isOwner) {
      return null;
    }

    try {
      if (deps.hasSecretKey()) {
        return await deps.signWithAdmin(
          profile.avatarPath,
          AVATAR_SIGNED_URL_TTL_SECONDS
        );
      }

      if (isOwner) {
        return await deps.signWithOwnerSession(
          profile.avatarPath,
          AVATAR_SIGNED_URL_TTL_SECONDS
        );
      }

      return null;
    } catch {
      return null;
    }
  };
}

const resolveAuthorizedAvatarUrlCached = cache(
  async (
    profileId: string,
    avatarPath: string | null,
    isPublic: boolean,
    viewerUserId: string | null
  ) =>
    resolveAuthorizedAvatarUrlImpl(
      { id: profileId, avatarPath, isPublic },
      viewerUserId
    )
);

const resolveAuthorizedAvatarUrlImpl = createAvatarSignedUrlResolver({
  isConfigured: isSupabaseConfigured,
  hasSecretKey: hasSupabaseSecretKey,
  signWithAdmin: async (path, expiresIn) => {
    const admin = createAdminClient();
    const { data, error } = await admin.storage
      .from("avatars")
      .createSignedUrl(path, expiresIn);
    return error || !data?.signedUrl ? null : data.signedUrl;
  },
  signWithOwnerSession: async (path, expiresIn) => {
    const supabase = await createClient();
    const { data, error } = await supabase.storage
      .from("avatars")
      .createSignedUrl(path, expiresIn);
    return error || !data?.signedUrl ? null : data.signedUrl;
  },
});

export async function resolveAuthorizedAvatarUrl(
  profile: { id: string; avatarPath: string | null; isPublic: boolean },
  viewerUserId: string | null
): Promise<string | null> {
  return resolveAuthorizedAvatarUrlCached(
    profile.id,
    profile.avatarPath,
    profile.isPublic,
    viewerUserId
  );
}
