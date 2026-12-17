"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { DemoNoticeBanner } from "@/components/shared/demo-notice-banner";
import {
  forgotPasswordSchema,
  loginFormSchema,
  registerFormSchema,
  type ForgotPasswordInput,
  type LoginFormInput,
  type RegisterFormInput,
} from "@/features/auth/schemas/auth-schemas";
import {
  loginAction,
  registerAction,
  requestPasswordRecoveryAction,
} from "@/features/auth/actions/auth-actions";

type AuthMode = "login" | "register" | "forgot-password";

function UnconfiguredNotice() {
  return (
    <DemoNoticeBanner
      compact
      message="Supabase authentication is not configured in this environment. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (see docs/SUPABASE_SETUP.md)."
    />
  );
}

function LoginFormContent({ isConfigured }: { isConfigured: boolean }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormInput>({
    resolver: zodResolver(loginFormSchema),
  });

  async function onSubmit(values: LoginFormInput) {
    setServerError(null);
    if (!isConfigured) {
      setServerError(
        "Supabase authentication is not configured in this environment yet."
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await loginAction(values);
      if (!result.ok) {
        setServerError(result.error ?? "Invalid email or password.");
        return;
      }

      toast.success("Signed in successfully.");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setServerError("Unable to reach authentication service. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#823344] bg-[#211218] px-3.5 py-2.5 text-xs text-[#fca5b1]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="login-email">Email Address</Label>
        <Input
          id="login-email"
          type="email"
          placeholder="email@example.com"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
        {errors.email ? (
          <p role="alert" className="text-xs text-[#fca5b1]">
            {errors.email.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="login-password">Password</Label>
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-[#a799ff] hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <Input
            id="login-password"
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            className="pr-11"
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#adb6cf] hover:bg-[#1f2435] hover:text-[#f1f3f9]"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        {errors.password ? (
          <p role="alert" className="text-xs text-[#fca5b1]">
            {errors.password.message}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        disabled={submitting || !isConfigured}
        className="w-full"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Signing in...</span>
          </>
        ) : isConfigured ? (
          "Log in"
        ) : (
          "Log in (Supabase setup required)"
        )}
      </Button>
    </form>
  );
}

function RegisterFormContent({ isConfigured }: { isConfigured: boolean }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [awaitingVerification, setAwaitingVerification] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterFormInput>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      acceptTerms: false,
    },
  });

  async function onSubmit(values: RegisterFormInput) {
    setServerError(null);
    if (!isConfigured) {
      setServerError(
        "Supabase authentication is not configured in this environment yet."
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await registerAction(values);

      if (!result.ok) {
        if (result.fieldErrors) {
          for (const [field, msg] of Object.entries(result.fieldErrors)) {
            if (field in values) {
              setError(field as keyof RegisterFormInput, { message: msg });
            }
          }
        }
        setServerError(result.error ?? "Unable to create account.");
        return;
      }

      if (result.data?.requiresEmailVerification) {
        setAwaitingVerification(true);
        toast.success("Account created. Check your email to confirm your account.");
        return;
      }

      toast.success("Account and member profile created.");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setServerError("Unable to reach registration service. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (awaitingVerification) {
    return (
      <div className="rounded-lg border border-[#246952] bg-[#10201b] p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-5 w-5 text-[#34d399]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#f1f3f9]">
            Check Your Inbox
          </h2>
        </div>
        <p className="text-sm text-[#d9e0f2]">
          Your Lunex Community account was created. Open the verification link
          sent by Supabase Auth to activate your session.
        </p>
        <div className="pt-1">
          <Link
            href="/login"
            className="inline-flex min-h-10 items-center justify-center rounded-md bg-[#6552e8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7563f2]"
          >
            Go to Log in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#823344] bg-[#211218] px-3.5 py-2.5 text-xs text-[#fca5b1]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="register-display-name">Display Name</Label>
        <Input
          id="register-display-name"
          placeholder="e.g., Nadia"
          autoComplete="name"
          aria-invalid={Boolean(errors.displayName)}
          {...register("displayName")}
        />
        {errors.displayName ? (
          <p role="alert" className="text-xs text-[#fca5b1]">
            {errors.displayName.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="register-username">Username</Label>
        <Input
          id="register-username"
          placeholder="e.g., nadia_builds"
          autoComplete="username"
          aria-invalid={Boolean(errors.username)}
          {...register("username")}
        />
        <p className="text-[11px] text-[#8e98b5]">
          3-20 characters: letters, numbers, and underscores only.
        </p>
        {errors.username ? (
          <p role="alert" className="text-xs text-[#fca5b1]">
            {errors.username.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="register-ign">Minecraft IGN (Optional)</Label>
        <Input
          id="register-ign"
          placeholder="Your Java or Bedrock in-game name"
          aria-invalid={Boolean(errors.minecraftIgn)}
          {...register("minecraftIgn")}
        />
        {errors.minecraftIgn ? (
          <p role="alert" className="text-xs text-[#fca5b1]">
            {errors.minecraftIgn.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="register-email">Email Address</Label>
        <Input
          id="register-email"
          type="email"
          placeholder="email@example.com"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
        {errors.email ? (
          <p role="alert" className="text-xs text-[#fca5b1]">
            {errors.email.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="register-password">Password</Label>
        <div className="relative">
          <Input
            id="register-password"
            type={showPassword ? "text" : "password"}
            placeholder="8+ chars with letters and numbers"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password)}
            className="pr-11"
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#adb6cf] hover:bg-[#1f2435] hover:text-[#f1f3f9]"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        {errors.password ? (
          <p role="alert" className="text-xs text-[#fca5b1]">
            {errors.password.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="register-confirm-password">Confirm Password</Label>
        <div className="relative">
          <Input
            id="register-confirm-password"
            type={showConfirm ? "text" : "password"}
            placeholder="Re-enter password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.confirmPassword)}
            className="pr-11"
            {...register("confirmPassword")}
          />
          <button
            type="button"
            onClick={() => setShowConfirm((prev) => !prev)}
            aria-label={
              showConfirm ? "Hide confirm password" : "Show confirm password"
            }
            className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#adb6cf] hover:bg-[#1f2435] hover:text-[#f1f3f9]"
          >
            {showConfirm ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        {errors.confirmPassword ? (
          <p role="alert" className="text-xs text-[#fca5b1]">
            {errors.confirmPassword.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label className="flex items-start gap-2.5 text-xs text-[#adb6cf]">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 rounded border-[#55628c] bg-[#141722] accent-[#6552e8]"
            {...register("acceptTerms")}
          />
          <span>
            I agree to the{" "}
            <Link href="/terms" className="text-[#a799ff] hover:underline">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-[#a799ff] hover:underline">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        {errors.acceptTerms ? (
          <p role="alert" className="text-xs text-[#fca5b1]">
            {errors.acceptTerms.message}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        disabled={submitting || !isConfigured}
        className="w-full"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Creating account...</span>
          </>
        ) : isConfigured ? (
          "Create Account"
        ) : (
          "Create Account (Supabase setup required)"
        )}
      </Button>
    </form>
  );
}

function ForgotPasswordFormContent({ isConfigured }: { isConfigured: boolean }) {
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  async function onSubmit(values: ForgotPasswordInput) {
    setServerError(null);
    if (!isConfigured) {
      setServerError(
        "Supabase authentication is not configured in this environment yet."
      );
      return;
    }

    setSubmitting(true);
    const result = await requestPasswordRecoveryAction(values);
    setSubmitting(false);

    if (!result.ok) {
      setServerError(result.error ?? "Unable to send recovery email.");
      return;
    }

    setSent(true);
    toast.success("Password recovery request submitted.");
  }

  if (sent) {
    return (
      <div className="rounded-lg border border-[#246952] bg-[#10201b] p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-5 w-5 text-[#34d399]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#f1f3f9]">
            Recovery Request Submitted
          </h2>
        </div>
        <p className="text-sm text-[#d9e0f2]">
          If an account exists for that email address and email delivery is
          configured in Supabase Auth, a password reset link will be sent to
          your inbox.
        </p>
        <div className="pt-1">
          <Link
            href="/login"
            className="inline-flex min-h-10 items-center justify-center rounded-md bg-[#6552e8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7563f2]"
          >
            Back to Log in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#823344] bg-[#211218] px-3.5 py-2.5 text-xs text-[#fca5b1]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="forgot-email">Email Address</Label>
        <Input
          id="forgot-email"
          type="email"
          placeholder="email@example.com"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
        {errors.email ? (
          <p role="alert" className="text-xs text-[#fca5b1]">
            {errors.email.message}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        disabled={submitting || !isConfigured}
        className="w-full"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Sending request...</span>
          </>
        ) : isConfigured ? (
          "Send Recovery Email"
        ) : (
          "Send Recovery Email (Supabase setup required)"
        )}
      </Button>
    </form>
  );
}

export function AuthFormClient({
  mode,
  isConfigured,
}: {
  mode: AuthMode;
  isConfigured: boolean;
}) {
  const title =
    mode === "login"
      ? "Log in to Lunex Community"
      : mode === "register"
        ? "Create a Lunex Community Account"
        : "Reset Your Password";

  const subtitle =
    mode === "login"
      ? "Sign in with your Supabase-backed Lunex Community account."
      : mode === "register"
        ? "Create your member account and reserve your Lunex username."
        : "Request a password recovery link through Supabase Auth.";

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6 lg:py-16">
      <div className="rounded-lg border border-[#2d3550] bg-[#0e1017] p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold text-[#f1f3f9]">
            {title}
          </h1>
          <p className="text-sm text-[#adb6cf]">{subtitle}</p>
        </div>

        {!isConfigured ? <UnconfiguredNotice /> : null}

        {mode === "login" ? (
          <LoginFormContent isConfigured={isConfigured} />
        ) : mode === "register" ? (
          <RegisterFormContent isConfigured={isConfigured} />
        ) : (
          <ForgotPasswordFormContent isConfigured={isConfigured} />
        )}

        <div className="border-t border-[#242a3d] pt-4 text-center text-xs text-[#adb6cf]">
          {mode === "login" ? (
            <p>
              New to LunexSMP?{" "}
              <Link href="/register" className="font-semibold text-[#a799ff] hover:underline">
                Register an account
              </Link>
            </p>
          ) : (
            <p>
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-[#a799ff] hover:underline">
                Log in
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
