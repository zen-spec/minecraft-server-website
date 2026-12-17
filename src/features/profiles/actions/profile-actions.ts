"use server";

import { revalidatePath } from "next/cache";
import { isValidUserAvatarPath, resolveAuthorizedAvatarUrl } from "@/lib/supabase/storage";
import { AuthorizationError, requireUser } from "@/lib/security/authorization";
import { sanitizePublicErrorMessage } from "@/lib/security/validation";
import {
  avatarPathSchema,
  profileUpdateSchema,
} from "@/features/profiles/schemas/profile-schemas";
import { updateOwnMemberProfile } from "@/features/profiles/services/profile-service";
import { ProfileRepositoryError } from "@/server/dal/profiles";
import type { ActionResult } from "@/types/auth";
import type { PrivateMemberProfile } from "@/types/profile";

export async function updateOwnProfileAction(
  rawInput: unknown
): Promise<ActionResult<PrivateMemberProfile>> {
  const parsed = profileUpdateSchema.safeParse(rawInput);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Please review the highlighted fields.",
      fieldErrors,
      code: "VALIDATION_ERROR",
    };
  }

  try {
    const updated = await updateOwnMemberProfile(parsed.data);
    revalidatePath("/", "layout");
    revalidatePath("/dashboard");
    revalidatePath("/settings/profile");
    revalidatePath(`/members/${updated.username}`);
    return { ok: true, data: updated };
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { ok: false, error: err.message, code: "UNAUTHORIZED" };
    }
    if (err instanceof ProfileRepositoryError) {
      return {
        ok: false,
        error: err.message,
        fieldErrors:
          err.code === "DUPLICATE_USERNAME"
            ? { username: err.message }
            : undefined,
        code: err.code,
      };
    }
    return {
      ok: false,
      error: sanitizePublicErrorMessage(err, "Unable to update profile."),
      code: "PROFILE_UPDATE_FAILED",
    };
  }
}

export async function getSignedAvatarPreviewAction(
  rawPath: unknown
): Promise<ActionResult<{ signedUrl: string | null }>> {
  const parsed = avatarPathSchema.safeParse(rawPath);
  if (!parsed.success || !parsed.data) {
    return {
      ok: false,
      error: "Invalid avatar path.",
      code: "VALIDATION_ERROR",
    };
  }

  try {
    const user = await requireUser();
    if (!isValidUserAvatarPath(user.id, parsed.data)) {
      return {
        ok: false,
        error: "You do not have permission to sign another user's avatar.",
        code: "FORBIDDEN",
      };
    }

    const signedUrl = await resolveAuthorizedAvatarUrl(
      { id: user.id, avatarPath: parsed.data, isPublic: false },
      user.id
    );

    return { ok: true, data: { signedUrl } };
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { ok: false, error: err.message, code: "UNAUTHORIZED" };
    }
    return {
      ok: false,
      error: sanitizePublicErrorMessage(
        err,
        "Unable to generate avatar preview URL."
      ),
      code: "AVATAR_SIGN_FAILED",
    };
  }
}
