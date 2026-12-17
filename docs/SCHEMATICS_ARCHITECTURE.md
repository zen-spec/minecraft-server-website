# Lunex Community Schematic Library Architecture

## Overview

Phase 3 replaces the mock schematic data previously powering `/schematics`, `/schematics/upload`, `/schematics/[slug]`, and the `/dashboard` uploads/favorites tabs with a full Supabase PostgreSQL, Row Level Security (RLS), private Supabase Storage, and moderated publishing architecture.

Unrelated pages (`/`, `/members/[username]`, `/leaderboard`, `/showcase`, `/wiki`) keep their existing modular layout and components (`SchematicCard`, `SchematicGrid`, `SchematicPreview`).

## Modular Structure

### 1. App Router Pages (`src/app/schematics/*` & `/dashboard`)
- `src/app/schematics/page.tsx`: Dynamic Server Component parsing query params (`q`, `category`, `version`, `format`, `sort`, `page`) via `schematicListQuerySchema` and rendering `<SchematicLibraryLiveClient />`. Catches `SchematicRepositoryError` (`SCHEMA_MISSING` etc.) gracefully into `<ErrorState />`.
- `src/app/schematics/upload/page.tsx`: Protected route (middleware edge + `redirect("/login")`) rendering the two-stage upload interface `<SchematicUploadClient />`.
- `src/app/schematics/[slug]/page.tsx`: Dynamic Server Component rendering `<SchematicDetailLiveClient />` with signed preview URLs, authorized download trigger, favorites, reporting, author version uploads, and staff quick controls.
- `src/app/schematics/moderation/page.tsx`: Staff-only portal gated by `loadSchematicModerationData()` rendering `<SchematicModerationClient />`.
- `src/app/dashboard/page.tsx` & `src/components/dashboard/dashboard-client.tsx`: Connects real member `uploads` (`draft`, `pending_review`, `approved`, `rejected`) and `favorites`.

### 2. Feature Layer (`src/features/schematics/`)
- `types/schematic.ts`: Domain interfaces for categories, summaries, detail records, versions, reports, and moderation logs.
- `schemas/schematic-schemas.ts`: Strict `.strict()` Zod validation, path validation regexes, size bounds, and extension allowlists.
- `utils/formatters.ts`: Human-readable dimension, file size, and excerpt helpers.
- `services/schematic-service.ts`: Central `createSchematicService` with dependency injection + exported service functions (`listSchematics`, `getSchematicBySlug`, `createSchematicDraft`, `reserveSchematicUpload`, `finalizeSchematicUpload`, `updateSchematicMetadata`, `submitSchematicForReview`, `reserveSchematicVersion`, `finalizeSchematicVersion`, `toggleSchematicFavorite`, `reportSchematic`, `requestSchematicDownload`, `inspectPendingSchematicFile`, `listMemberUploads`, `listMemberFavorites`, `moderateSchematic`, `moderateSchematicVersion`, `reviewSchematicReport`, `manageSchematicCategory`).
- `queries/schematic-queries.ts` & `actions/schematic-actions.ts`: Server queries and Server Actions returning structured `ActionResult<T>`.

### 3. Isolated Server DAL (`src/server/dal/`)
- `schematic-errors.ts`
- `schematics.ts`
- `schematic-versions.ts`
- `schematic-storage.ts`
- `schematic-favorites.ts`
- `schematic-reports.ts`
- `schematic-moderation.ts`
