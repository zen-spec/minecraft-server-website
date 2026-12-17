import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { verifySupabaseAuthParams } from "@/features/auth/services/auth-service";

function sanitizeRedirectPath(nextParam: string | null): string {
  if (!nextParam) return "/dashboard";
  if (
    nextParam.startsWith("/") &&
    !nextParam.startsWith("//") &&
    /^\/[a-zA-Z0-9\-_\/?=&]*$/.test(nextParam)
  ) {
    return nextParam;
  }
  return "/dashboard";
}

export async function GET(request: NextRequest): Promise<Response> {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code") ?? undefined;
  const tokenHash = searchParams.get("token_hash") ?? undefined;
  const type = searchParams.get("type") ?? undefined;
  const nextPath = sanitizeRedirectPath(searchParams.get("next"));

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/login?error=unconfigured", origin));
  }

  const verified = await verifySupabaseAuthParams({
    code,
    tokenHash,
    type,
  });

  if (!verified.ok) {
    if (nextPath.startsWith("/reset-password")) {
      return NextResponse.redirect(
        new URL("/reset-password?error=invalid_token", origin)
      );
    }
    if (nextPath.startsWith("/verify-email")) {
      return NextResponse.redirect(
        new URL("/verify-email?status=invalid", origin)
      );
    }
    return NextResponse.redirect(new URL("/login?error=auth_callback", origin));
  }

  return NextResponse.redirect(new URL(nextPath, origin));
}
