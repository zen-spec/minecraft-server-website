import { NextResponse } from "next/server";
import { SupabaseConfigError } from "@/lib/supabase/config";
import { getPublicProfileByUsername } from "@/features/profiles/services/profile-service";
import { ProfileRepositoryError } from "@/server/dal/profiles";

export async function GET(
  _request: Request,
  context: { params: Promise<{ username: string }> }
): Promise<Response> {
  try {
    const { username } = await context.params;
    const profile = await getPublicProfileByUsername(username);
    if (!profile) {
      return NextResponse.json(
        { error: "Public member profile not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ profile }, { status: 200 });
  } catch (err) {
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
      { error: "Unable to load public profile." },
      { status: 500 }
    );
  }
}
