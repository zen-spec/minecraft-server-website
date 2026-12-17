import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/security/authorization";
import { verifySupabaseAuthParams } from "@/features/auth/services/auth-service";
import { ResetPasswordClient } from "@/components/auth/reset-password-client";

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Complete your Lunex Community password reset.",
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{
    code?: string;
    token_hash?: string;
    type?: string;
    error?: string;
  }>;
}) {
  const params = await searchParams;
  let hasRecoverySession = false;

  if (params.code || (params.token_hash && params.type)) {
    const verified = await verifySupabaseAuthParams({
      code: params.code,
      tokenHash: params.token_hash,
      type: params.type,
    });
    hasRecoverySession = verified.ok;
  } else if (params.error !== "invalid_token") {
    const user = await getCurrentUser();
    hasRecoverySession = Boolean(user);
  }

  return <ResetPasswordClient hasRecoverySession={hasRecoverySession} />;
}
