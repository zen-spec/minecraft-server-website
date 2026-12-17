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
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from "@/features/auth/schemas/auth-schemas";
import { completePasswordRecoveryAction } from "@/features/auth/actions/auth-actions";

export function ResetPasswordClient({
  hasRecoverySession,
}: {
  hasRecoverySession: boolean;
}) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: ResetPasswordInput) {
    setServerError(null);
    setSubmitting(true);
    const result = await completePasswordRecoveryAction(values);
    setSubmitting(false);

    if (!result.ok) {
      setServerError(result.error ?? "Unable to reset password.");
      return;
    }

    setDone(true);
    toast.success("Password updated. Redirecting to dashboard.");
    setTimeout(() => {
      router.push("/dashboard");
      router.refresh();
    }, 1000);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6 lg:py-16">
      <div className="rounded-lg border border-[#2d3550] bg-[#0e1017] p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold text-[#f1f3f9]">
            Set a New Password
          </h1>
          <p className="text-sm text-[#adb6cf]">
            Complete password recovery for your Lunex Community account.
          </p>
        </div>

        {!hasRecoverySession ? (
          <div
            role="alert"
            className="rounded-lg border border-[#823344] bg-[#211218] p-4 space-y-3 text-sm text-[#fca5b1]"
          >
            <p>
              This password recovery link is missing required verification
              session credentials or has expired.
            </p>
            <Link
              href="/forgot-password"
              className="inline-flex min-h-10 items-center rounded-md bg-[#6552e8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7563f2]"
            >
              Request a New Recovery Link
            </Link>
          </div>
        ) : done ? (
          <div className="rounded-lg border border-[#246952] bg-[#10201b] p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-[#34d399]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#f1f3f9]">
                Password Reset Complete
              </h2>
            </div>
            <p className="text-sm text-[#d9e0f2]">
              Your password has been updated cleanly.
            </p>
            <Link
              href="/dashboard"
              className="inline-flex min-h-10 items-center justify-center rounded-md bg-[#6552e8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7563f2]"
            >
              Go to Dashboard
            </Link>
          </div>
        ) : (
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
              <Label htmlFor="reset-password">New Password</Label>
              <div className="relative">
                <Input
                  id="reset-password"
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
              <Label htmlFor="reset-confirm-password">Confirm New Password</Label>
              <Input
                id="reset-confirm-password"
                type={showPassword ? "text" : "password"}
                placeholder="Re-enter new password"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.confirmPassword)}
                {...register("confirmPassword")}
              />
              {errors.confirmPassword ? (
                <p role="alert" className="text-xs text-[#fca5b1]">
                  {errors.confirmPassword.message}
                </p>
              ) : null}
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Updating password...</span>
                </>
              ) : (
                "Update Password"
              )}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
