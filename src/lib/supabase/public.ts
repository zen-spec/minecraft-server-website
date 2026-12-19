import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import type { Database } from "@/types/database";

/**
 * Cookie-free public Supabase client for caching genuinely public, non-sensitive
 * tables (e.g. active forum/schematic categories) via Next.js unstable_cache.
 * Never use this for authenticated, private, or user-specific queries.
 */
export function createPublicAnonClient() {
  const { url, publishableKey } = getSupabasePublicConfig();
  return createClient<Database>(url, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
