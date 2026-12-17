# Distributed Rate Limiting & Fallback Policies

Rate limiting uses Upstash Redis REST pipelines (`INCR`, `EXPIRE ... NX`, `TTL`) inside [`src/lib/security/rate-limit.ts`](../src/lib/security/rate-limit.ts). Keys are prefixed with `lunex:rl:`.

## Operation-Specific Failure Policies

Every call site uses an explicit `RateLimitFailurePolicy` via `RATE_LIMIT_FAILURE_POLICIES`:

| Operation | Policy | Scope & Limit | Rationale |
| --- | --- | --- | --- |
| Login (`loginAction`) | `fail-closed` | Email (`15 / 300s`) + Client IP (`30 / 300s`) | Prevents credential stuffing if Redis is unreachable or misconfigured |
| Registration (`registerAction`) | `fail-closed` | Email (`10 / 300s`) + Client IP (`10 / 300s`) | Prevents account spam floods |
| Password Recovery (`requestPasswordRecoveryAction`) | `fail-closed` | Email (`5 / 300s`) | Prevents verification/recovery email abuse |
| Schematic Upload Reservation & Finalization | `fail-closed` | User (`8 / 600s` reserve, `10 / 600s` finalize) | Protects Storage reservations and database state |
| Schematic & Forum Moderation | `fail-closed` | Staff User (`60 / 60s`) | Protects audit-logged moderation endpoints |
| Schematic Downloads | `fail-closed` | User (`20 / 300s`) | Protects signed download URL generation |
| Forum Thread / Reply Creation | `fail-closed` | User (`5 / 300s` threads, `20 / 300s` replies) | Prevents content spam floods during outages |
| Forum & Schematic Reports | `fail-closed` | User (`10 / 300s` forum, `8 / 300s` schematic) | Prevents moderation queue flooding |
| Reactions & Schematic Favorites | `fail-open` | User (`60 / 60s`) | Protected at DB layer by `UNIQUE (target_id, user_id)` constraints; preserves read/engagement availability |
| Forum & Schematic Search | `fail-open` | Auth User (`30 / 60s`) / Anon (`15 / 60s`) | Keeps public browsing and search online during transient Redis blips |

In `production` (`NODE_ENV === "production"`), missing Upstash credentials cause `fail-closed` operations to reject (`failureReason: "unconfigured"`). Outside production (local development or unit tests without `.env.local`), missing credentials degrade safely unless `failClosedWhenUnconfigured: true` is explicitly configured.

## Reverse-Proxy & Anonymous Client Identification

`resolveAnonymousClientIdentifier()` prevents spoofing and avoids collapsing all unidentified visitors into a single shared bucket:

1. **`x-vercel-forwarded-for`**: Used first when present (authoritative edge header set by Vercel). Parsed and validated via `node:net` `isIP()`, then SHA-256 hashed (`ip:<hash16>`).
2. **`x-real-ip` / `cf-connecting-ip` / `x-forwarded-for`**: Checked **only** when running on Vercel (`VERCEL` env present) or when `TRUST_PROXY_FORWARDING=true` is explicitly configured. For `x-forwarded-for`, the rightmost valid proxy-appended IP is hashed rather than client-prepended values.
3. **Browser attribute fingerprint (`fp:<hash16>`)**: When no trusted IP is present (for example, direct local connections or stripped proxy headers), hashes normalized `user-agent`, `accept-language`, and `sec-ch-ua` so distinct visitors do not collide and rotating spoofed `X-Forwarded-For` headers does not bypass limits.
4. **Headerless fallback (`ephemeral:<id>`)**: When neither a trusted IP nor identifying client headers exist, assigns an isolated ephemeral identifier rather than a global shared `"anon"` bucket that could let one visitor block all others.

## Redis Timeout & Error Safety

- All Upstash REST requests enforce a `3000 ms` `AbortSignal.timeout`.
- Network throws, timeouts (`TimeoutError`/`AbortError`), HTTP `401`/`403` authentication errors, HTTP `5xx` responses, and Redis pipeline command errors are caught inside `check()` / `checkRateLimit()`, never leak credentials or emit unhandled rejections, and map to structured `failureReason` values.
