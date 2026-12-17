"use server";

import { revalidatePath } from "next/cache";
import { logServerError } from "@/lib/logging/server-logger";
import { SupabaseConfigError } from "@/lib/supabase/config";
import { AuthorizationError } from "@/lib/security/authorization";
import {
  checkRateLimit,
  getAnonymousClientIdentifier,
  RATE_LIMIT_FAILURE_POLICIES,
} from "@/lib/security/rate-limit";
import { sanitizePublicErrorMessage } from "@/lib/security/validation";
import {
  forgotPasswordSchema,
  loginFormSchema,
  registerFormSchema,
  resetPasswordSchema,
} from "@/features/auth/schemas/auth-schemas";
import {
  AuthServiceError,
  loginWithEmailPassword,
  logoutCurrentSession,
  registerWithEmailPassword,
  sendAccountVerificationEmail,
  sendPasswordRecoveryEmail,
  updatePasswordForCurrentSession,
} from "@/features/auth/services/auth-service";
import { ProfileRepositoryError } from "@/server/dal/profiles";
import type { ActionResult } from "@/types/auth";

export async function loginAction(rawInput: unknown): Promise<ActionResult> {
  const parsed = loginFormSchema.safeParse(rawInput);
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
      error: parsed.error.issues[0]?.message ?? "Invalid login credentials.",
      fieldErrors,
      code: "VALIDATION_ERROR",
    };
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const anonId = await getAnonymousClientIdentifier();
  const [emailRate, ipRate] = await Promise.all([
    checkRateLimit(`login:email:${normalizedEmail}`, 15, 300, {
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.authLogin,
    }),
    checkRateLimit(`login:${anonId}`, 30, 300, {
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.authLogin,
    }),
  ]);
  if (!emailRate.allowed || !ipRate.allowed) {
    const blockedByOutage = Boolean(emailRate.failureReason || ipRate.failureReason);
    return {
      ok: false,
      error: blockedByOutage
        ? "Sign-in protection service is temporarily unavailable. Please try again shortly."
        : "Too many login attempts. Please try again later.",
      code: blockedByOutage ? "RATE_LIMIT_UNAVAILABLE" : "RATE_LIMITED",
    };
  }

  try {
    await loginWithEmailPassword(parsed.data);
    revalidatePath("/", "layout");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (err) {
    if (err instanceof SupabaseConfigError) {
      return { ok: false, error: err.message, code: "BACKEND_UNCONFIGURED" };
    }
    if (err instanceof AuthServiceError) {
      return { ok: false, error: err.message, code: err.code };
    }
    return {
      ok: false,
      error: "Invalid email or password.",
      code: "LOGIN_FAILED",
    };
  }
}

export async function registerAction(
  rawInput: unknown
): Promise<ActionResult<{ requiresEmailVerification: boolean }>> {
  const parsed = registerFormSchema.safeParse(rawInput);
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
        "Please review your registration details.",
      fieldErrors,
      code: "VALIDATION_ERROR",
    };
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const anonId = await getAnonymousClientIdentifier();
  const [emailRate, ipRate] = await Promise.all([
    checkRateLimit(`register:email:${normalizedEmail}`, 10, 300, {
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.authRegister,
    }),
    checkRateLimit(`register:${anonId}`, 10, 300, {
      failurePolicy: RATE_LIMIT_FAILURE_POLICIES.authRegister,
    }),
  ]);
  if (!emailRate.allowed || !ipRate.allowed) {
    const blockedByOutage = Boolean(emailRate.failureReason || ipRate.failureReason);
    return {
      ok: false,
      error: blockedByOutage
        ? "Registration protection service is temporarily unavailable. Please try again shortly."
        : "Too many registration attempts. Please try again later.",
      code: blockedByOutage ? "RATE_LIMIT_UNAVAILABLE" : "RATE_LIMITED",
    };
  }

  try {
    const result = await registerWithEmailPassword({
      email: parsed.data.email,
      password: parsed.data.password,
      username: parsed.data.username,
      displayName: parsed.data.displayName,
      minecraftIgn: parsed.data.minecraftIgn ?? null,
    });
    revalidatePath("/", "layout");
    revalidatePath("/dashboard");
    return { ok: true, data: result };
  } catch (err) {
    if (err instanceof SupabaseConfigError) {
      const ref = logServerError({
        scope: "auth.actions",
        operation: "registerAction",
        code: "BACKEND_UNCONFIGURED",
        message: err.message,
      });
      return {
        ok: false,
        error: `Authentication service is not properly configured (Ref: ${ref}).`,
        code: "BACKEND_UNCONFIGURED",
      };
    }
    if (err instanceof ProfileRepositoryError) {
      if (err.code === "DUPLICATE_USERNAME") {
        return {
          ok: false,
          error: err.message,
          fieldErrors: { username: err.message },
          code: "DUPLICATE_USERNAME",
        };
      }
      const refSuffix = err.correlationId ? ` (Ref: ${err.correlationId})` : "";
      return {
        ok: false,
        error: `${err.message}${refSuffix}`,
        code: err.code,
      };
    }
    if (err instanceof AuthServiceError) {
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
    const ref = logServerError({
      scope: "auth.actions",
      operation: "registerAction",
      code: "REGISTRATION_FAILED",
      message: err instanceof Error ? err.message : "Unknown registration error",
    });
    return {
      ok: false,
      error: `Unable to complete registration right now. Please try again (Ref: ${ref}).`,
      code: "REGISTRATION_FAILED",
    };
  }
}

export async function logoutAction(): Promise<ActionResult> {
  try {
    await logoutCurrentSession();
    revalidatePath("/", "layout");
    revalidatePath("/dashboard");
    revalidatePath("/settings/profile");
    return { ok: true };
  } catch (err) {
    if (err instanceof SupabaseConfigError) {
      return { ok: false, error: err.message, code: "BACKEND_UNCONFIGURED" };
    }
    return {
      ok: false,
      error: sanitizePublicErrorMessage(err, "Unable to sign out right now."),
      code: "LOGOUT_FAILED",
    };
  }
}

export async function requestPasswordRecoveryAction(
  rawInput: unknown
): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Enter a valid email address.",
      fieldErrors: {
        email: parsed.error.issues[0]?.message ?? "Invalid email.",
      },
      code: "VALIDATION_ERROR",
    };
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const rate = await checkRateLimit(`recovery:email:${normalizedEmail}`, 5, 300, {
    failurePolicy: RATE_LIMIT_FAILURE_POLICIES.authRecovery,
  });
  if (!rate.allowed) {
    return {
      ok: false,
      error: rate.failureReason
        ? "Recovery protection service is temporarily unavailable. Please try again shortly."
        : "Too many recovery attempts. Please wait a few minutes.",
      code: rate.failureReason ? "RATE_LIMIT_UNAVAILABLE" : "RATE_LIMITED",
    };
  }

  try {
    await sendPasswordRecoveryEmail(parsed.data.email);
    return { ok: true };
  } catch (err) {
    if (err instanceof SupabaseConfigError) {
      return {
        ok: false,
        error: err.message,
        code: "BACKEND_UNCONFIGURED",
      };
    }
    // Neutral success to avoid revealing whether an email exists.
    return { ok: true };
  }
}

export async function completePasswordRecoveryAction(
  rawInput: unknown
): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(rawInput);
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
      error: parsed.error.issues[0]?.message ?? "Invalid password reset submission.",
      fieldErrors,
      code: "VALIDATION_ERROR",
    };
  }

  try {
    await updatePasswordForCurrentSession(parsed.data.password);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return {
        ok: false,
        error:
          "Your password recovery session has expired or is missing. Request a new recovery email.",
        code: "UNAUTHORIZED",
      };
    }
    return {
      ok: false,
      error: sanitizePublicErrorMessage(
        err,
        "Invalid or expired password recovery session."
      ),
      code: "RECOVERY_FAILED",
    };
  }
}

export async function sendVerificationEmailAction(): Promise<ActionResult> {
  try {
    await sendAccountVerificationEmail();
    return { ok: true };
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { ok: false, error: err.message, code: "UNAUTHORIZED" };
    }
    if (err instanceof SupabaseConfigError) {
      return { ok: false, error: err.message, code: "BACKEND_UNCONFIGURED" };
    }
    return {
      ok: false,
      error: sanitizePublicErrorMessage(
        err,
        "Unable to send verification email."
      ),
      code: "VERIFICATION_FAILED",
    };
  }
}
