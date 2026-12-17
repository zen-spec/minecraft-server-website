# Two-Stage Schematic Upload Workflow & Deployment

## Upload Flow

### Stage 1: Reserve Upload (`reserveSchematicUploadAction`)
1. Server verifies authenticated Supabase session (`requireUser`) and checks upload reservation rate limit (`schematic:reserve:{userId}`).
2. Server validates metadata and file extension/size constraints with Zod (`reserveSchematicUploadSchema`).
3. Server generates `schematicId`, unique `slug`, and unpredictable object paths:
   - `filePath = "{userId}/{schematicId}/{fileUuid}.{ext}"`
   - `previewPath = "{userId}/{schematicId}/{previewUuid}.{png|jpg|webp}"` (optional)
4. Inserts database row in `public.schematics` with `status = 'pending_upload'` (or `'draft'`).
5. Returns reservation paths to the browser. Client-supplied storage paths are never accepted.

### Stage 2: Direct Upload & Finalize
1. Browser uploads binary (and optional preview) directly to private Supabase Storage using the authenticated member session (`upsert: false`). Storage RLS enforces exact path ownership and reservation state.
2. Client invokes `finalizeSchematicUploadAction({ schematicId })`.
3. Server verifies ownership, confirms the object exists in Storage (`verifyUploadedStorageObject`), checks verified byte size and allowed MIME type, and calls `finalize_schematic_upload` RPC to transition the submission into `pending_review`.

## Deployment & Migration Steps

1. Preview pending database migrations:
   ```powershell
   npx --yes supabase db push --dry-run --remote
   ```
2. Apply migration after review:
   ```powershell
   npx --yes supabase db push --remote
   ```
3. Optional Vercel environment variables for distributed rate limiting:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
4. Verify live database & storage rules safely using [`supabase/tests/schematics_rls_and_storage.sql`](../supabase/tests/schematics_rls_and_storage.sql).
