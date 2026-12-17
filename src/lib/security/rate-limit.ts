import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { isIP } from "node:net";
import { headers } from "next/headers";

/**
 * Rate limiter interface prepared for serverless distribution (Upstash Redis REST).
 * Do NOT implement a fake in-memory Map limiter in serverless production and claim
 * it enforces global limits across cold starts or multiple regions.
 */
export type RateLimitFailurePolicy = "fail-closed" | "fail-open";

export type RateLimitFailureReason =
  | "unconfigured"
  | "redis_auth_error"
  | "redis_timeout"
  | "redis_http_error"
  | "redis_command_error"
  | "redis_network_error";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number | null;
  resetAt: number | null;
  enforced: boolean;
  failurePolicy?: RateLimitFailurePolicy;
  failureReason?: RateLimitFailureReason;
}

export interface RateLimiter {
  check(
    key: string,
    limit: number,
    windowSeconds: number,
    options?: { failurePolicy?: RateLimitFailurePolicy }
  ): Promise<RateLimitResult>;
}

/**
 * Centralized operation-specific Redis failure policies.
 * - Sensitive mutations & authentication fail CLOSED when Redis fails/unavailable in production.
 * - Reactions & public search/browsing fail OPEN with safe fallback limits.
 */
export const RATE_LIMIT_FAILURE_POLICIES = {
  authLogin: "fail-closed",
  authRegister: "fail-closed",
  authRecovery: "fail-closed",
  schematicReserve: "fail-closed",
  schematicFinalize: "fail-closed",
  schematicModeration: "fail-closed",
  schematicDownload: "fail-closed",
  schematicReport: "fail-closed",
  schematicFavorite: "fail-open",
  schematicSearch: "fail-open",
  forumThreadCreate: "fail-closed",
  forumPostCreate: "fail-closed",
  forumModeration: "fail-closed",
  forumReport: "fail-closed",
  forumReaction: "fail-open",
  forumSearch: "fail-open",
} as const satisfies Record<string, RateLimitFailurePolicy>;

function buildFailureResult(
  policy: RateLimitFailurePolicy,
  reason: RateLimitFailureReason
): RateLimitResult {
  return {
    allowed: policy !== "fail-closed",
    remaining: policy === "fail-closed" ? 0 : null,
    resetAt: null,
    enforced: false,
    failurePolicy: policy,
    failureReason: reason,
  };
}

/**
 * Default fallback limiter when Upstash Redis credentials are missing.
 * Fails closed when `failClosedWhenUnconfigured` is enabled (defaults to NODE_ENV === "production").
 */
export function createUnconfiguredRateLimiter(options?: {
  failClosedWhenUnconfigured?: boolean;
}): RateLimiter {
  const blockInCurrentEnv =
    options?.failClosedWhenUnconfigured ??
    process.env.NODE_ENV === "production";

  return {
    async check(_key, _limit, _windowSeconds, checkOptions): Promise<RateLimitResult> {
      const policy = checkOptions?.failurePolicy ?? "fail-open";
      const effectivePolicy: RateLimitFailurePolicy =
        policy === "fail-closed" && blockInCurrentEnv ? "fail-closed" : "fail-open";
      return buildFailureResult(effectivePolicy, "unconfigured");
    },
  };
}

export const unconfiguredRateLimiter: RateLimiter = {
  async check(_key, _limit, _windowSeconds, options): Promise<RateLimitResult> {
    return createUnconfiguredRateLimiter().check("", 0, 0, options);
  },
};

export function isUpstashRateLimitConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  );
}

/**
 * Distributed fixed-window limiter backed by Upstash Redis REST pipeline.
 */
export function createUpstashRestRateLimiter(config?: {
  url?: string;
  token?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  failClosedWhenUnconfigured?: boolean;
}): RateLimiter {
  const url = (config?.url ?? process.env.UPSTASH_REDIS_REST_URL ?? "")
    .trim()
    .replace(/\/+$/, "");
  const token = (
    config?.token ??
    process.env.UPSTASH_REDIS_REST_TOKEN ??
    ""
  ).trim();
  const timeoutMs = config?.timeoutMs ?? 3000;
  const fetchFn = config?.fetchImpl ?? fetch;

  if (!url || !token) {
    return createUnconfiguredRateLimiter({
      failClosedWhenUnconfigured: config?.failClosedWhenUnconfigured,
    });
  }

  return {
    async check(
      key: string,
      limit: number,
      windowSeconds: number,
      options?: { failurePolicy?: RateLimitFailurePolicy }
    ): Promise<RateLimitResult> {
      const policy = options?.failurePolicy ?? "fail-open";
      const namespacedKey = `lunex:rl:${key}`;

      try {
        const res = await fetchFn(`${url}/pipeline`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify([
            ["INCR", namespacedKey],
            ["EXPIRE", namespacedKey, String(windowSeconds), "NX"],
            ["TTL", namespacedKey],
          ]),
          cache: "no-store",
          signal:
            typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
              ? AbortSignal.timeout(timeoutMs)
              : undefined,
        });

        if (res.status === 401 || res.status === 403) {
          return buildFailureResult(policy, "redis_auth_error");
        }

        if (!res.ok) {
          return buildFailureResult(policy, "redis_http_error");
        }

        const payload = (await res.json()) as Array<{
          result?: unknown;
          error?: string;
        }>;
        const incrEntry = payload?.[0];
        if (!incrEntry || typeof incrEntry.error === "string") {
          return buildFailureResult(policy, "redis_command_error");
        }

        const count = Number(incrEntry.result);
        if (!Number.isFinite(count) || count <= 0) {
          return buildFailureResult(policy, "redis_command_error");
        }

        const rawTtl = Number(payload?.[2]?.result ?? windowSeconds);
        const ttl =
          Number.isFinite(rawTtl) && rawTtl > 0 ? rawTtl : windowSeconds;
        const resetAt = Date.now() + ttl * 1000;
        const remaining = Math.max(0, limit - count);

        return {
          allowed: count <= limit,
          remaining,
          resetAt,
          enforced: true,
          failurePolicy: policy,
        };
      } catch (err) {
        const errName = err instanceof Error ? err.name : "";
        const errMsg = err instanceof Error ? err.message.toLowerCase() : "";
        const isTimeout =
          errName === "TimeoutError" ||
          errName === "AbortError" ||
          errMsg.includes("timeout") ||
          errMsg.includes("timed out") ||
          errMsg.includes("aborted");

        return buildFailureResult(
          policy,
          isTimeout ? "redis_timeout" : "redis_network_error"
        );
      }
    },
  };
}

function parseSingleValidIp(rawValue: string | null | undefined): string | null {
  if (!rawValue) return null;
  const candidate = rawValue.trim();
  if (!candidate || candidate.length > 64) return null;
  return isIP(candidate) !== 0 ? candidate : null;
}

function hashIdentifier(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 16);
}

/**
 * Resolves a rate-limit identifier for unauthenticated requests without blindly
 * trusting client-supplied `X-Forwarded-For` headers or putting all unidentified
 * visitors into a single shared bucket.
 *
 * Trust hierarchy:
 * 1. `x-vercel-forwarded-for`: authoritative edge client IP set by Vercel.
 * 2. `x-real-ip`: valid single IP set by Vercel / trusted reverse proxy.
 * 3. `x-forwarded-for` / `cf-connecting-ip`: accepted ONLY when running behind
 *    Vercel (`VERCEL=1`) or explicit `TRUST_PROXY_FORWARDING=true`, taking the
 *    last proxy-verified hop in `x-forwarded-for` to defeat prepended spoofing.
 * 4. If no trusted IP exists, hashes normalized browser/request attributes
 *    (`user-agent` + `accept-language` + `sec-ch-ua`) into `fp:<hash>` so distinct
 *    visitors do not collide.
 * 5. If even those attributes are absent, generates an isolated `ephemeral:<uuid>`
 *    bucket instead of a single global `"anon"` bucket that could be self-DoSed.
 */
export function resolveAnonymousClientIdentifier(
  headerSource: Pick<Headers, "get">,
  options?: { trustProxyForwarding?: boolean }
): string {
  const trustForwarding =
    options?.trustProxyForwarding ??
    (Boolean(process.env.VERCEL) ||
      process.env.TRUST_PROXY_FORWARDING === "true");

  // 1. Authoritative Vercel edge header
  const vercelIp = parseSingleValidIp(
    headerSource.get("x-vercel-forwarded-for")?.split(",").at(-1)
  );
  if (vercelIp) {
    return `ip:${hashIdentifier(vercelIp)}`;
  }

  // 2. Trusted reverse-proxy single IP header (only when proxy mode or Vercel active)
  if (trustForwarding) {
    const realIp = parseSingleValidIp(headerSource.get("x-real-ip"));
    if (realIp) {
      return `ip:${hashIdentifier(realIp)}`;
    }

    const cfIp = parseSingleValidIp(headerSource.get("cf-connecting-ip"));
    if (cfIp) {
      return `ip:${hashIdentifier(cfIp)}`;
    }

    // Read rightmost hop appended by the trusted edge proxy rather than client-prepended first hop
    const xffParts = (headerSource.get("x-forwarded-for") ?? "")
      .split(",")
      .map((part) => parseSingleValidIp(part))
      .filter((ip): ip is string => Boolean(ip));
    if (xffParts.length > 0) {
      return `ip:${hashIdentifier(xffParts[xffParts.length - 1])}`;
    }
  }

  // 3. Fallback when proxy IP headers are absent or untrusted: per-client fingerprint shard
  const ua = headerSource.get("user-agent")?.trim().slice(0, 200) ?? "";
  const lang = headerSource.get("accept-language")?.trim().slice(0, 64) ?? "";
  const secChUa = headerSource.get("sec-ch-ua")?.trim().slice(0, 120) ?? "";

  if (ua || lang || secChUa) {
    return `fp:${hashIdentifier(`${ua}|${lang}|${secChUa}`)}`;
  }

  // 4. Isolated non-shared bucket when no identifying attributes exist
  return `ephemeral:${randomUUID().replace(/-/g, "").slice(0, 12)}`;
}

export async function getAnonymousClientIdentifier(): Promise<string> {
  try {
    const reqHeaders = await headers();
    return resolveAnonymousClientIdentifier(reqHeaders);
  } catch {
    return `ephemeral:${randomUUID().replace(/-/g, "").slice(0, 12)}`;
  }
}

export interface CheckRateLimitOptions {
  limiter?: RateLimiter;
  failurePolicy?: RateLimitFailurePolicy;
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
  limiterOrOptions?: RateLimiter | CheckRateLimitOptions
): Promise<RateLimitResult> {
  const isOptionsObj =
    limiterOrOptions !== undefined &&
    !("check" in limiterOrOptions && typeof limiterOrOptions.check === "function");

  const customLimiter = isOptionsObj
    ? (limiterOrOptions as CheckRateLimitOptions).limiter
    : (limiterOrOptions as RateLimiter | undefined);
  const failurePolicy = isOptionsObj
    ? ((limiterOrOptions as CheckRateLimitOptions).failurePolicy ?? "fail-open")
    : "fail-open";

  const activeLimiter =
    customLimiter ??
    (isUpstashRateLimitConfigured()
      ? createUpstashRestRateLimiter()
      : unconfiguredRateLimiter);

  try {
    return await activeLimiter.check(key, limit, windowSeconds, {
      failurePolicy,
    });
  } catch {
    return buildFailureResult(failurePolicy, "redis_network_error");
  }
}
