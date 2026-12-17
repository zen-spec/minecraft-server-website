import { NextResponse } from "next/server";
import {
  getSupabasePublicConfig,
  SupabaseConfigError,
} from "@/lib/supabase/config";
import { AuthorizationError } from "@/lib/security/authorization";
import {
  sanitizePublicErrorMessage,
  validateSameOrigin,
} from "@/lib/security/validation";
import { profileUpdateSchema } from "@/features/profiles/schemas/profile-schemas";
import {
  getCurrentMemberProfile,
  updateOwnMemberProfile,
} from "@/features/profiles/services/profile-service";
import { ProfileRepositoryError } from "@/server/dal/profiles";

export async function GET(): Promise<Response> {
  try {
    const profile = await getCurrentMemberProfile();
    if (!profile) {
      return NextResponse.json(
        { error: "Member profile was not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ profile }, { status: 200 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof SupabaseConfigError) {
      return NextResponse.json(
        { error: "Backend service is not configured." },
        { status: 503 }
      );
    }
    if (err instanceof ProfileRepositoryError && err.code === "SCHEMA_MISSING") {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: sanitizePublicErrorMessage(err, "Unable to load profile.") },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request): Promise<Response> {
  try {
    const config = getSupabasePublicConfig();
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (!validateSameOrigin(origin, host, config.appUrl)) {
      return NextResponse.json(
        { error: "Invalid request origin." },
        { status: 403 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const parsed = profileUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid profile update.",
        },
        { status: 400 }
      );
    }

    const updated = await updateOwnMemberProfile(parsed.data);
    return NextResponse.json({ profile: updated }, { status: 200 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof ProfileRepositoryError) {
      const status =
        err.code === "DUPLICATE_USERNAME"
          ? 409
          : err.code === "FORBIDDEN"
            ? 403
            : err.code === "SCHEMA_MISSING"
              ? 503
              : 400;
      return NextResponse.json({ error: err.message }, { status });
    }
    if (err instanceof SupabaseConfigError) {
      return NextResponse.json(
        { error: "Backend service is not configured." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: sanitizePublicErrorMessage(err, "Unable to update profile.") },
      { status: 500 }
    );
  }
}
