# Forum Security Boundaries & Migration Guide

## Security Controls Implemented

1. **Zero Client Trust for Identity or Counters**
   - `author_id` / `reporter_id` / `user_id` are always derived from verified server session (`requireUser()` / `auth.uid()`).
   - `view_count`, `reply_count`, `reaction_count`, `is_pinned`, `is_locked`, and `status` cannot be mutated via client form payloads (Zod `.strict()` rejects unknown properties; PostgreSQL column `GRANT`s and trigger guards block direct column tampering).

2. **Safe Markdown Rendering (`SafeMarkdown`)**
   - Located at `src/features/forum/utils/safe-markdown.tsx`.
   - Parses blocks (`#`/`##`/`###`, fenced code blocks, blockquotes, unordered/ordered lists, paragraphs) and inline tokens (code, bold, italic, links) directly into React elements without `dangerouslySetInnerHTML`.
   - Raw HTML tags such as `<script>` or `<img onerror=...>` render as escaped literal text nodes.
   - Hyperlinks only permit `http:`, `https:`, or relative `/` paths (blocking `javascript:`, `data:`, etc.) and apply `rel="noopener noreferrer nofollow"` on external links.

3. **Content Bounds & Abuse Protection Hooks**
   - `MAX_THREAD_TITLE_LENGTH = 120` (minimum 8 chars)
   - `MAX_THREAD_CONTENT_LENGTH = 10000` (minimum 24 chars)
   - `MAX_POST_CONTENT_LENGTH = 4000` (minimum 3 chars)
   - `MAX_MENTIONS_PER_MESSAGE = 10`
   - `MAX_REPLY_DEPTH = 2` (thread reply -> depth 1 -> depth 2 max)
   - Rate-limit hook calls (`checkRateLimit` in `src/lib/security/rate-limit.ts`) are wired for thread creation, reply creation, reactions, reports, and search queries. Distributed rate limiting requires connecting Upstash Redis credentials in a production environment.

4. **Diagnostic Logging**
   - DAL failures translate raw PostgreSQL/PostgREST codes inside `src/server/dal/forum-errors.ts` via `logServerError`, generating a correlation ID on the server while returning sanitized messages to the client.

## Migration Instructions (Preview & Manual Apply)

1. Preview pending migrations against your linked Supabase project:
   ```powershell
   npx --yes supabase db push --dry-run --remote
   ```
2. After reviewing `supabase/migrations/20261216000003_forum_system.sql`, apply it manually with explicit approval:
   ```powershell
   npx --yes supabase db push --remote
   ```
3. Verify RLS and security triggers against your database using `supabase/tests/forum_rls_and_security.sql` (inside a `BEGIN ... ROLLBACK` transaction).

## Testing Scope & Limitations
- `tests/forum.test.ts` covers Zod validation, `createForumService` auth/ownership/lock/depth/moderation boundaries using mocked DAL dependencies, `SafeMarkdown` React tree safety, and static SQL migration inspection.
- End-to-end live Postgres RLS enforcement and view-counter concurrency require executing against a database where `20261216000003_forum_system.sql` has actually been applied.
