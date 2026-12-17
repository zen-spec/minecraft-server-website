import { z } from "zod";

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 20;
export const USERNAME_REGEX = /^[a-zA-Z0-9_]+$/;
export const MINECRAFT_IGN_REGEX = /^[a-zA-Z0-9_]{3,16}$/;
export const RESERVED_USERNAMES = new Set([
  "admin",
  "administrator",
  "moderator",
  "mod",
  "owner",
  "staff",
  "system",
  "support",
  "lunex",
  "lunexsmp",
  "api",
  "auth",
  "login",
  "register",
  "dashboard",
  "settings",
  "profile",
  "profiles",
  "null",
  "undefined",
]);

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

export const usernameSchema = z
  .string()
  .trim()
  .min(
    USERNAME_MIN_LENGTH,
    `Username must be at least ${USERNAME_MIN_LENGTH} characters.`
  )
  .max(
    USERNAME_MAX_LENGTH,
    `Username cannot exceed ${USERNAME_MAX_LENGTH} characters.`
  )
  .regex(
    USERNAME_REGEX,
    "Username may only contain letters, numbers, and underscores."
  )
  .refine(
    (value) => !RESERVED_USERNAMES.has(normalizeUsername(value)),
    "This username is reserved and cannot be used."
  );

export const displayNameSchema = z
  .string()
  .trim()
  .min(2, "Display name must be at least 2 characters.")
  .max(40, "Display name cannot exceed 40 characters.");

export const emailSchema = z
  .string()
  .trim()
  .min(5, "Enter a valid email address.")
  .max(254, "Email address is too long.")
  .email("Enter a valid email address (e.g., player@example.com).");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password cannot exceed 128 characters.")
  .refine(
    (val) => /[a-zA-Z]/.test(val) && /[0-9]/.test(val),
    "Password must include at least one letter and one number."
  );

export const minecraftIgnSchema = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || MINECRAFT_IGN_REGEX.test(value),
    "Minecraft IGN must be 3-16 characters using letters, numbers, or underscores."
  );

export const bioSchema = z
  .string()
  .trim()
  .max(400, "Bio cannot exceed 400 characters.");

export const avatarPathSchema = z
  .string()
  .trim()
  .max(255, "Avatar path is too long.")
  .refine(
    (value) =>
      value === "" ||
      (/^[0-9a-fA-F-]{36}\/[a-zA-Z0-9._-]+$/.test(value) &&
        !value.includes("..")),
    "Avatar path must match user_id/filename format."
  );

export const profileUpdateSchema = z
  .object({
    displayName: displayNameSchema,
    username: usernameSchema,
    minecraftIgn: minecraftIgnSchema.optional().nullable(),
    bio: bioSchema.optional().nullable(),
    avatarPath: avatarPathSchema.optional().nullable(),
    isPublic: z.boolean(),
  })
  .strict();

export function validateSameOrigin(
  requestOrigin: string | null,
  requestHost: string | null,
  allowedAppUrl?: string | null
): boolean {
  if (!requestOrigin) {
    return false;
  }

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(requestOrigin);
  } catch {
    return false;
  }

  if (requestHost && parsedOrigin.host === requestHost) {
    return true;
  }

  if (allowedAppUrl) {
    try {
      const allowed = new URL(allowedAppUrl);
      return parsedOrigin.origin === allowed.origin;
    } catch {
      return false;
    }
  }

  return false;
}

export function sanitizePublicErrorMessage(
  err: unknown,
  fallback = "An unexpected error occurred."
): string {
  if (
    err &&
    typeof err === "object" &&
    "name" in err &&
    err.name === "SupabaseConfigError"
  ) {
    return "Backend service is not configured yet. Please review docs/SUPABASE_SETUP.md.";
  }
  if (err instanceof Error && err.message) {
    const msg = err.message;
    // Never reflect secrets or raw keys back to callers.
    if (/api[_-]?key|secret|token|password|sb_secret_|service_role/i.test(msg)) {
      return fallback;
    }
    return msg;
  }
  return fallback;
}
