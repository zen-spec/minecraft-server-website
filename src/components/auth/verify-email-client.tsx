"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { sendVerificationEmailAction } from "@/features/auth/actions/auth-actions";

interface VerifyEmailClientProps {
  status: "verified" | "invalid" | "pending";
  errorMessage?: string;
  isLoggedIn: boolean;
}

export function VerifyEmailClient({
  status,
  errorMessage,
  isLoggedIn,
}: VerifyEmailClientProps) {
  const [sending, setSending] = useState(false);

  async function handleResend() {
    setSending(true);
    const result = await sendVerificationEmailAction();
    setSending(false);

    if (!result.ok) {
      toast.error(result.error ?? "Unable to send verification email.");
      return;
    }

    toast.success("Verification email requested. Check your inbox.");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6 lg:py-16">
      <div className="rounded-lg border border-[#2d3550] bg-[#0e1017] p-6 sm:p-8 space-y-5">
        {status === "verified" ? (
          <>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-6 w-6 text-[#34d399]" aria-hidden="true" />
              <h1 className="font-display text-2xl font-bold text-[#f1f3f9]">
                Email Verified
              </h1>
            </div>
            <p className="text-sm text-[#d9e0f2]">
              Your email address has been verified via Supabase Auth.
            </p>
            <Link
              href={isLoggedIn ? "/dashboard" : "/login"}
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-[#6552e8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#7563f2]"
            >
              {isLoggedIn ? "Go to Dashboard" : "Log in"}
            </Link>
          </>
        ) : status === "invalid" ? (
          <>
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-6 w-6 text-[#fca5b1]" aria-hidden="true" />
              <h1 className="font-display text-2xl font-bold text-[#f1f3f9]">
                Verification Failed
              </h1>
            </div>
            <p className="text-sm text-[#fca5b1]">
              {errorMessage ||
                "The verification link is invalid or has expired."}
            </p>
            {isLoggedIn ? (
              <Button onClick={handleResend} disabled={sending}>
                {sending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Sending...</span>
                  </>
                ) : (
                  "Resend Verification Email"
                )}
              </Button>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center justify-center rounded-md bg-[#6552e8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#7563f2]"
              >
                Log in to Request New Link
              </Link>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center gap-2.5">
              <MailCheck className="h-6 w-6 text-[#59a6e8]" aria-hidden="true" />
              <h1 className="font-display text-2xl font-bold text-[#f1f3f9]">
                Email Verification
              </h1>
            </div>
            <p className="text-sm text-[#adb6cf]">
              Verify your email address using the link sent by Supabase Auth.
              Make sure SMTP email delivery is enabled in your Supabase project
              settings.
            </p>
            {isLoggedIn ? (
              <Button onClick={handleResend} disabled={sending}>
                {sending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Sending verification email...</span>
                  </>
                ) : (
                  "Send Verification Email"
                )}
              </Button>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center justify-center rounded-md bg-[#6552e8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#7563f2]"
              >
                Log in
              </Link>
            )}
          </>
        )}
      </div>
    </div>
  );
}
