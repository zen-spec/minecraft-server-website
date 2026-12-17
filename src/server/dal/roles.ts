import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, hasSupabaseSecretKey } from "@/lib/supabase/admin";
import type { AppRole } from "@/types/auth";

export async function getCurrentUserRole(
  targetUserId: string
): Promise<AppRole> {
  if (!isSupabaseConfigured()) {
    return "member";
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user && user.id === targetUserId) {
      const { data, error } = await supabase.rpc("get_my_role");
      if (!error && data) {
        return data;
      }
      return "member";
    }

    if (hasSupabaseSecretKey()) {
      const admin = createAdminClient();
      const { data, error } = await admin
        .from("user_roles")
        .select("role")
        .eq("user_id", targetUserId)
        .maybeSingle();

      if (!error && data?.role) {
        return data.role;
      }
    }

    return "member";
  } catch {
    return "member";
  }
}
