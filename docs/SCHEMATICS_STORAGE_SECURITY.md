# Schematics Storage Security & Signed URL Design

## Buckets

1. **`schematics` (Private — `public = FALSE`)**
   - Limit: **10 MB** (`10485760` bytes), configurable via `SCHEMATIC_MAX_FILE_BYTES`.
   - Allowed MIME types: `application/octet-stream`, `application/gzip`, `application/x-gzip`, `application/zip`.
   - Accepted extensions: `.schem`, `.schematic`, `.litematic`.
   - Object path format (server-generated UUIDs):
     `{user_id}/{schematic_id}/{generated_uuid}.{ext}`

2. **`schematic_previews` (Private — `public = FALSE`)**
   - Limit: **5 MB** (`5242880` bytes), configurable via `PREVIEW_MAX_FILE_BYTES`.
   - Allowed MIME types: `image/png`, `image/jpeg`, `image/webp`.
   - SVG uploads are explicitly rejected in Zod validation, Storage bucket MIME rules, and Storage RLS regex checks.
   - Object path format:
     `{user_id}/{schematic_id}/{generated_uuid}.{png|jpg|jpeg|webp}`

## Storage RLS Policies

- **Zero overwrites**: Neither bucket grants `UPDATE` on `storage.objects`. Every upload or new version writes to a fresh UUID key.
- **Reservation-locked `INSERT`**: `schematics_insert_reserved_own` verifies that `(storage.foldername(name))[1] = auth.uid()` AND a matching `pending_upload` row already exists in `public.schematics` or `public.schematic_versions` for that exact `file_path`.
- **Owner/Staff `SELECT`**: Direct object inspection is limited to the file owner or verified staff (`is_my_min_role('moderator')`).

## Signed Download & Preview Delivery

- **Downloads (`DOWNLOAD_SIGNED_URL_TTL_SECONDS = 120`)**:
  `requestSchematicDownload()` authenticates the user, verifies `status === 'approved'` and `deleted_at === null`, creates a 120-second signed download URL (never stored in the database), and only then calls `record_schematic_download` RPC.
- **Previews (`PREVIEW_SIGNED_URL_TTL_SECONDS = 300`)**:
  `resolveAuthorizedPreviewUrl()` only signs preview URLs when the schematic is `approved` OR the viewer is the author / verified staff.

## Security & Rate Limiting Boundaries

- Never parse or execute `.schem` / `.schematic` / `.litematic` files or extract archives inside Next.js / Vercel handlers.
- Distributed rate limiting uses Upstash Redis REST pipeline (`src/lib/security/rate-limit.ts`) when `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set. Without those environment variables, `checkRateLimit` explicitly reports `enforced: false`.
