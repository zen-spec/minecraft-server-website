import { NextResponse } from "next/server";
import { SupabaseConfigError } from "@/lib/supabase/config";
import {
  AuthorizationError,
  requireStaff,
} from "@/lib/security/authorization";

export async function GET(): Promise<Response> {
  try {
    const { user, staff } = await requireStaff("moderator");
    return NextResponse.json(
      {
        userId: user.id,
        role: staff.highestRole,
      },
      { status: 200 }
    );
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
    return NextResponse.json(
      { error: "Unable to verify staff authorization." },
      { status: 500 }
    );
  }
}
