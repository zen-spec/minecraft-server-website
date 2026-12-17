import "server-only";
import type { EmailOtpType } from "@supabase/supabase-js";
import { logServerError } from "@/lib/logging/server-logger";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/security/authorization";
import { normalizeUsername } from "@/lib/security/validation";
import { checkUsernameAvailableInDb } from "@/server/dal/profiles";

export class AuthServiceError extends Error {
  public readonly code:
    | "INVALID_CREDENTIALS"
    | "DUPLICATE_USERNAME"
    | "EMAIL_UNCONFIRMED"
    | "REGISTRATION_FAILED"
    | "TOKEN_INVALID";
  public readonly correlationId?: string;

  constructor(
    message: string,
    code:
      | "INVALID_CREDENTIALS"
      | "DUPLICATE_USERNAME"
      | "EMAIL_UNCONFIRMED"
      | "REGISTRATION_FAILED"
      | "TOKEN_INVALID",
    correlationId?: string
  ) {
    super(message);
    this.name = "AuthServiceError";
    this.code = code;
    this.correlationId = correlationId;
  }
}

export async function checkUsernameAvailable(username: string): Promise<{
  available: boolean;
  normalized: string;
}> {
  const normalized = normalizeUsername(username);
  const available = await checkUsernameAvailableInDb(username);
  return { available, normalized };
}

export async function registerWithEmailPassword(input: {
  email: string;
  password: string;
  username: string;
  displayName: string;
  minecraftIgn?: string | null;
}): Promise<{ requiresEmailVerification: boolean }> {
  const { appUrl } = getSupabasePublicConfig();
  const cleanUsername = input.username.trim();
  const { available } = await checkUsernameAvailable(cleanUsername);

  if (!available) {
    throw new AuthServiceError(
      "This username is already taken.",
      "DUPLICATE_USERNAME"
    );
  }

  const supabase = await createClient();
  // Only non-privileged profile fields are passed to signup metadata.
  // PostgreSQL trigger on_auth_user_created enforces default role='member'.
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: `${appUrl}/auth/callback?next=/verify-email`,
      data: {
        username: cleanUsername,
        display_name: input.displayName.trim(),
        minecraft_ign: input.minecraftIgn?.trim() || null,
      },
    },
  });

  if (error) {
    const msg = error.message.toLowerCase();
    const correlationId = logServerError({
      scope: "auth.service",
      operation: "registerWithEmailPassword",
      code: error.code ?? "SIGNUP_ERROR",
      httpStatus: error.status ?? null,
      message: error.message,
    });

    if (msg.includes("username") || msg.includes("duplicate")) {
      throw new AuthServiceError(
        "This username is already taken.",
        "DUPLICATE_USERNAME",
        correlationId
      );
    }

    if (msg.includes("user already registered")) {
      throw new AuthServiceError(
        "Unable to complete registration with that email address. Try logging in or resetting your password.",
        "REGISTRATION_FAILED",
        correlationId
      );
    }

    throw new AuthServiceError(
      `Unable to complete registration right now. Please try again (Ref: ${correlationId}).`,
      "REGISTRATION_FAILED",
      correlationId
    );
  }

  return {
    requiresEmailVerification: !data.session,
  };
}

export async function loginWithEmailPassword(input: {
  email: string;
  password: string;
}): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: input.email.trim(),
    password: input.password,
  });

  if (error) {
    logServerError({
      scope: "auth.service",
      operation: "loginWithEmailPassword",
      code: error.code ?? "INVALID_CREDENTIALS",
      httpStatus: error.status ?? null,
      message: error.message,
    });
    // Keep error generic so authentication responses never reveal registered accounts.
    throw new AuthServiceError(
      "Invalid email or password.",
      "INVALID_CREDENTIALS"
    );
  }
}

export async function logoutCurrentSession(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
}

export async function sendPasswordRecoveryEmail(email: string): Promise<void> {
  const { appUrl } = getSupabasePublicConfig();
  const supabase = await createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${appUrl}/auth/callback?next=/reset-password`,
  });

  if (error) {
    logServerError({
      scope: "auth.service",
      operation: "sendPasswordRecoveryEmail",
      code: error.code ?? "RECOVERY_REQUEST_ERROR",
      httpStatus: error.status ?? null,
      message: error.message,
    });
  }
}

export async function updatePasswordForCurrentSession(
  password: string
): Promise<void> {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    const correlationId = logServerError({
      scope: "auth.service",
      operation: "updatePasswordForCurrentSession",
      code: error.code ?? "PASSWORD_UPDATE_ERROR",
      httpStatus: error.status ?? null,
      message: error.message,
    });
    throw new AuthServiceError(
      `Unable to update password right now (Ref: ${correlationId}).`,
      "TOKEN_INVALID",
      correlationId
    );
  }
}

export async function sendAccountVerificationEmail(): Promise<void> {
  const user = await requireUser();
  const { appUrl } = getSupabasePublicConfig();
  const supabase = await createClient();

  const { error } = await supabase.auth.resend({
    type: "signup",
    email: user.email,
    options: {
      emailRedirectTo: `${appUrl}/auth/callback?next=/verify-email`,
    },
  });

  if (error) {
    const correlationId = logServerError({
      scope: "auth.service",
      operation: "sendAccountVerificationEmail",
      code: error.code ?? "VERIFICATION_RESEND_ERROR",
      httpStatus: error.status ?? null,
      message: error.message,
    });
    throw new Error(
      `Unable to send verification email right now (Ref: ${correlationId}).`
    );
  }
}

export async function verifySupabaseAuthParams(params: {
  code?: string;
  tokenHash?: string;
  type?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();

  if (params.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(params.code);
    if (error) {
      logServerError({
        scope: "auth.service",
        operation: "exchangeCodeForSession",
        code: error.code ?? "AUTH_CALLBACK_ERROR",
        httpStatus: error.status ?? null,
        message: error.message,
      });
      return { ok: false, error: "Verification link is invalid or has expired." };
    }
    return { ok: true };
  }

  if (params.tokenHash && params.type) {
    const allowedTypes = new Set<EmailOtpType>([
      "signup",
      "email",
      "recovery",
      "email_change",
      "invite",
      "magiclink",
    ]);
    if (!allowedTypes.has(params.type as EmailOtpType)) {
      return { ok: false, error: "Unsupported verification token type." };
    }

    const { error } = await supabase.auth.verifyOtp({
      token_hash: params.tokenHash,
      type: params.type as EmailOtpType,
    });
    if (error) {
      logServerError({
        scope: "auth.service",
        operation: "verifyOtp",
        code: error.code ?? "OTP_VERIFY_ERROR",
        httpStatus: error.status ?? null,
        message: error.message,
      });
      return { ok: false, error: "Verification link is invalid or has expired." };
    }
    return { ok: true };
  }

  return { ok: false, error: "Missing verification parameters." };
}
