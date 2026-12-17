import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/security/authorization";
import { verifySupabaseAuthParams } from "@/features/auth/services/auth-service";
import { VerifyEmailClient } from "@/components/auth/verify-email-client";

export const metadata: Metadata = {
  title: "Verify Email",
  description: "Verify your email address for Lunex Community.",
};

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{
    code?: string;
    token_hash?: string;
    type?: string;
    status?: string;
  }>;
}) {
  const params = await searchParams;

  if (params.code || (params.token_hash && params.type)) {
    const result = await verifySupabaseAuthParams({
      code: params.code,
      tokenHash: params.token_hash,
      type: params.type,
    });
    const user = await getCurrentUser();

    return (
      <VerifyEmailClient
        status={result.ok ? "verified" : "invalid"}
        errorMessage={result.error}
        isLoggedIn={Boolean(user)}
      />
    );
  }

  const user = await getCurrentUser();
  if (params.status === "invalid") {
    return (
      <VerifyEmailClient
        status="invalid"
        errorMessage="The verification link is invalid or has expired."
        isLoggedIn={Boolean(user)}
      />
    );
  }

  if (user?.emailVerified) {
    return <VerifyEmailClient status="verified" isLoggedIn />;
  }

  return <VerifyEmailClient status="pending" isLoggedIn={Boolean(user)} />;
}
