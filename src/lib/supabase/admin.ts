import "server-only";
import { createClient } from "@supabase/supabase-js";
import {
  getSupabasePublicConfig,
  SupabaseConfigError,
} from "@/lib/supabase/config";
import type { Database } from "@/types/database";

export function hasSupabaseSecretKey(): boolean {
  return Boolean(process.env.SUPABASE_SECRET_KEY?.trim());
}

/**
 * Server-only privileged Supabase client using SUPABASE_SECRET_KEY.
 * Bypasses RLS: invoke strictly after explicit server-side authorization checks.
 */
export function createAdminClient() {
  const { url } = getSupabasePublicConfig();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();

  if (!secretKey) {
    throw new SupabaseConfigError(["SUPABASE_SECRET_KEY"]);
  }

  return createClient<Database>(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
