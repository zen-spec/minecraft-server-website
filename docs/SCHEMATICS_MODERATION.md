# Schematic Moderation Lifecycle & Staff Permissions

## Submission States

```
draft / pending_upload  ──(finalizeSchematicUpload)──▶  pending_review
                                                            │
                        ┌───────────────(moderate)──────────┴──────────────┐
                        ▼                                                  ▼
                    approved  ◀───(restore)───  hidden                  rejected
```

Only `approved` schematics (with `deleted_at IS NULL`) appear in `/schematics` and allow member downloads or favorites.

## Staff Capabilities (`/schematics/moderation`)

Authorization uses `public.user_roles` (`moderator`, `admin`, `owner`):
- **`moderator+`**:
  - Inspect pending submissions & download uploaded binaries safely (`inspectPendingSchematicFile` — never increments public `download_count`).
  - `approve`, `reject` (requires reason), `hide`, `restore`, `feature`, `unfeature` schematics via `moderate_schematic` RPC.
  - Approve or reject pending file versions via `moderate_schematic_version` RPC.
  - Review private reports via `review_schematic_report` RPC (`reviewed`, `dismissed`, `action_taken`).
  - Read append-only `schematic_moderation_logs`.
- **`admin` / `owner`**:
  - Manage schematic categories via `manage_schematic_category` RPC.
- **Self-Approval Protection**:
  - `moderate_schematic` and `moderate_schematic_version` forbid non-owners (`moderator` / `admin`) from approving their own submissions. Only the `owner` holds final administrative override.
