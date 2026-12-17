# Lunex Community Forum Architecture

## Overview

Phase 2 replaces the mock discussion data previously powering `/forum`, `/forum/create`, and `/forum/[slug]` with a full Supabase PostgreSQL, Row Level Security (RLS), Server Action, and scoped Realtime architecture, and adds `/forum/moderation` for staff workflows.

Unrelated pages (`/`, `/schematics`, `/showcase`, `/wiki`, `/leaderboard`, `/dashboard`, `/members/[username]`) retain their existing layout and modular components (`DiscussionCard` and `DiscussionCategory` stay intact).

## Layer Breakdown

### 1. App Router Entry Points (`src/app/forum/*`)
- `src/app/forum/page.tsx`: Server Component (`force-dynamic`) that parses URL query parameters (`q`, `category`, `sort`, `page`) via `forumListQuerySchema`, loads live categories + paginated threads via `loadForumIndexData`, and renders `<ForumIndexClient />`. Catches `ForumRepositoryError` (`SCHEMA_MISSING` or connection failures) into `<ErrorState />` cleanly.
- `src/app/forum/create/page.tsx`: Server Component (`force-dynamic`) protected at both middleware edge (`src/lib/supabase/middleware.ts`) and server render (`redirect("/login")` if unauthenticated), loading active categories via `loadForumCreateData` for `<CreateThreadClient />`.
- `src/app/forum/[slug]/page.tsx`: Server Component (`force-dynamic`) loading thread detail, nested replies (up to depth 2), viewer like/bookmark states, related discussions, and incrementing view counts via `loadThreadDetailData`.
- `src/app/forum/moderation/page.tsx`: Staff-only Server Component (`force-dynamic`) gated by `loadForumModerationData` (`getStaffMembership` -> redirects unauthorized members to `/forum`) rendering `<ForumModerationClient />`.

### 2. Modular Feature Layer (`src/features/forum/`)
- `types/forum.ts`: Clean frontend domain interfaces (`ForumCategoryItem`, `ForumThreadSummary`, `ForumThreadDetail`, `ForumPostItem`, `ForumReportItem`, `ForumModerationLogItem`, `PaginatedThreadsResult`).
- `schemas/forum-schemas.ts`: Strict Zod schemas with `.strict()` object validation (`createThreadSchema`, `updateThreadSchema`, `createPostSchema`, `updatePostSchema`, `createReportSchema`, `moderateThreadSchema`, `moderatePostSchema`, `reviewReportSchema`, `manageCategorySchema`, `forumListQuerySchema`).
- `utils/safe-markdown.tsx`: Pure React element AST renderer (`SafeMarkdown` + `extractPlainTextExcerpt`) without `dangerouslySetInnerHTML` and with URL protocol sanitization.
- `services/forum-service.ts`: Central domain service (`createForumService` for dependency-injected testing + exported singleton methods) enforcing authentication, ownership, lock/depth rules, rate limit hooks, and staff checks.
- `queries/forum-queries.ts`: Server-only data aggregators (`loadForumIndexData`, `loadForumCreateData`, `loadThreadDetailData`, `loadForumModerationData`).
- `actions/forum-actions.ts`: Next.js Server Actions returning structured `{ ok, data?, error?, fieldErrors?, code? }` payloads and calling `revalidatePath` on mutated routes.
- `components/*`: Client UI components (`ForumIndexClient`, `ForumThreadCard`, `ForumCategoryBadge`, `CreateThreadClient`, `ThreadDetailClient`, `ForumPostTree`, `ReportDialog`, `ForumModerationClient`).

### 3. Isolated Server Data Access Layer (`src/server/dal/forum-*.ts`)
All PostgreSQL queries and RPC calls are centralized inside `"server-only"` DAL modules:
- `forum-errors.ts`
- `forum-categories.ts`
- `forum-threads.ts`
- `forum-posts.ts`
- `forum-reactions.ts`
- `forum-bookmarks.ts`
- `forum-reports.ts`
- `forum-moderation.ts`

### 4. Search, Pagination, and Scoped Realtime
- **Search**: Generated `tsvector` column `search_tsv` on `public.forum_threads` with a GIN index (`websearch_to_tsquery` / indexed text search fallback).
- **Pagination**: Offset + deterministic tie-breaking (`created_at DESC, id DESC`, etc.) with bounded `pageSize` (default `8`) so full tables are never loaded into browser memory.
- **Realtime**: `<ThreadDetailClient />` subscribes selectively on `/forum/[slug]` to `postgres_changes` `INSERT` events on `public.forum_posts` filtered to `thread_id=eq.${thread.id}`, calling `router.refresh()` cleanly and unsubscribing on unmount. It does not open global subscriptions across all tables or anonymous list pages.
