import "server-only";
import { logServerError } from "@/lib/logging/server-logger";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import type { MemberProfileRecord } from "@/types/profile";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

export type ProfileRepositoryErrorCode =
  | "SCHEMA_MISSING"
  | "DUPLICATE_USERNAME"
  | "NOT_FOUND"
  | "FORBIDDEN"
  | "INVALID_URL"
  | "VALIDATION_CONSTRAINT"
  | "UNKNOWN";

export class ProfileRepositoryError extends Error {
  public readonly code: ProfileRepositoryErrorCode;
  public readonly correlationId?: string;

  constructor(
    message: string,
    code: ProfileRepositoryErrorCode,
    correlationId?: string
  ) {
    super(message);
    this.name = "ProfileRepositoryError";
    this.code = code;
    this.correlationId = correlationId;
  }
}

const PROFILE_SELECT_COLUMNS =
  "id, username, username_normalized, display_name, minecraft_ign, bio, avatar_path, is_public, created_at, updated_at" as const;

function mapRowToProfile(row: ProfileRow): MemberProfileRecord {
  return {
    id: row.id,
    username: row.username,
    usernameNormalized: row.username_normalized,
    displayName: row.display_name,
    minecraftIgn: row.minecraft_ign ?? null,
    bio: row.bio ?? null,
    avatarPath: row.avatar_path ?? null,
    isPublic: Boolean(row.is_public),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function translatePostgrestError(
  err: {
    code?: string;
    message?: string;
    details?: string | null;
    hint?: string | null;
  },
  operation = "profiles_query",
  httpStatus?: number | null
): never {
  const code = err.code ?? "";
  const msg = (err.message ?? "").toLowerCase();

  let mappedCode: ProfileRepositoryErrorCode = "UNKNOWN";
  let publicMessage =
    "Unable to complete the profile database request right now. Please try again shortly.";

  if (code === "PGRST125" || msg.includes("invalid path specified in request url")) {
    mappedCode = "INVALID_URL";
    publicMessage =
      "Backend service URL configuration is invalid. Please contact an administrator.";
  } else if (code === "42P01" || code === "PGRST205" || code === "PGRST202") {
    mappedCode = "SCHEMA_MISSING";
    publicMessage =
      "Database schema or function is not provisioned yet. Apply Supabase migrations first.";
  } else if (code === "23505" || msg.includes("duplicate key")) {
    mappedCode = "DUPLICATE_USERNAME";
    publicMessage = "This username is already taken.";
  } else if (code === "42501" || msg.includes("row-level security") || msg.includes("permission denied")) {
    mappedCode = "FORBIDDEN";
    publicMessage = "You do not have permission to perform this profile operation.";
  } else if (code === "23514" || code === "P0001") {
    mappedCode = "VALIDATION_CONSTRAINT";
    publicMessage =
      "Your profile details did not satisfy database format requirements.";
  }

  const correlationId = logServerError({
    scope: "dal.profiles",
    operation,
    code: mappedCode,
    pgCode: code || undefined,
    httpStatus: httpStatus ?? null,
    message: err.message,
    details: err.details,
    hint: err.hint,
  });

  throw new ProfileRepositoryError(publicMessage, mappedCode, correlationId);
}

export async function findProfileByUserId(
  userId: string
): Promise<MemberProfileRecord | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("profiles")
    .select(PROFILE_SELECT_COLUMNS)
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    translatePostgrestError(error, "findProfileByUserId", status);
  }

  return data ? mapRowToProfile(data) : null;
}

export async function findProfileByUsernameNormalized(
  normalized: string
): Promise<MemberProfileRecord | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const { data, error, status } = await supabase
    .from("profiles")
    .select(PROFILE_SELECT_COLUMNS)
    .eq("username_normalized", normalized)
    .maybeSingle();

  if (error) {
    translatePostgrestError(error, "findProfileByUsernameNormalized", status);
  }

  return data ? mapRowToProfile(data) : null;
}

export async function checkUsernameAvailableInDb(
  username: string
): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    return true;
  }

  const supabase = await createClient();
  const { data, error, status } = await supabase.rpc("is_username_available", {
    p_username: username,
  });

  if (error) {
    translatePostgrestError(error, "checkUsernameAvailableInDb", status);
  }

  return Boolean(data);
}

export async function updateProfileRow(
  userId: string,
  fields: {
    username: string;
    displayName: string;
    minecraftIgn: string | null;
    bio: string | null;
    avatarPath: string | null;
    isPublic: boolean;
  }
): Promise<MemberProfileRecord> {
  const supabase = await createClient();

  const { data, error, status } = await supabase
    .from("profiles")
    .update({
      username: fields.username,
      display_name: fields.displayName,
      minecraft_ign: fields.minecraftIgn,
      bio: fields.bio,
      avatar_path: fields.avatarPath,
      is_public: fields.isPublic,
    })
    .eq("id", userId)
    .select(PROFILE_SELECT_COLUMNS)
    .single();

  if (error) {
    translatePostgrestError(error, "updateProfileRow", status);
  }

  return mapRowToProfile(data);
}
