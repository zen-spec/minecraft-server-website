import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, hasSupabaseSecretKey } from "@/lib/supabase/admin";
import type { AppRole } from "@/types/auth";

export const getCurrentUserRole = cache(async function getCurrentUserRole(
  targetUserId: string
): Promise<AppRole> {
  if (!isSupabaseConfigured()) {
    return "member";
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_my_role");
    if (!error && data) {
      // Only trust get_my_role() if the caller is querying their own role;
      // otherwise check via admin client when available.
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user && user.id === targetUserId) {
        return data;
      }
    }

    if (hasSupabaseSecretKey()) {
      const admin = createAdminClient();
      const { data: roleRow, error: adminErr } = await admin
        .from("user_roles")
        .select("role")
        .eq("user_id", targetUserId)
        .maybeSingle();

      if (!adminErr && roleRow?.role) {
        return roleRow.role;
      }
    }

    return "member";
  } catch {
    return "member";
  }
});
