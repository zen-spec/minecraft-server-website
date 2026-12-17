export class SupabaseConfigError extends Error {
  public readonly missingKeys: string[];

  constructor(missingKeys: string[], customMessage?: string) {
    super(
      customMessage ??
        `Supabase configuration is incomplete. Missing environment variable(s): ${missingKeys.join(", ")}. See docs/SUPABASE_SETUP.md.`
    );
    this.name = "SupabaseConfigError";
    this.missingKeys = missingKeys;
  }
}

export interface SupabasePublicConfig {
  url: string;
  publishableKey: string;
  appUrl: string;
}

const SUPABASE_SERVICE_PATH_REGEX = /\/(rest|auth|storage|functions|realtime)\/v\d+\/?$/i;

export function normalizeSupabaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const parsed = new URL(trimmed);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Invalid protocol");
  }

  const normalizedPath = parsed.pathname
    .replace(SUPABASE_SERVICE_PATH_REGEX, "")
    .replace(/\/+$/, "");

  return `${parsed.origin}${normalizedPath}`;
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) return false;
  try {
    normalizeSupabaseUrl(url);
    return true;
  } catch {
    return false;
  }
}

export function getSupabasePublicConfig(): SupabasePublicConfig {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

  const missing: string[] = [];
  if (!rawUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!publishableKey) missing.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");

  if (missing.length > 0) {
    throw new SupabaseConfigError(missing);
  }

  let normalizedUrl: string;
  try {
    normalizedUrl = normalizeSupabaseUrl(rawUrl!);
  } catch {
    throw new SupabaseConfigError(
      ["NEXT_PUBLIC_SUPABASE_URL"],
      "NEXT_PUBLIC_SUPABASE_URL must be a valid Supabase project URL (for example, https://<project-ref>.supabase.co)."
    );
  }

  return {
    url: normalizedUrl,
    publishableKey: publishableKey!,
    appUrl: appUrl.replace(/\/+$/, ""),
  };
}
