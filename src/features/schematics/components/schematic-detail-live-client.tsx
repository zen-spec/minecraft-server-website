"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  EyeOff,
  FilePlus2,
  Heart,
  History,
  Layers,
  Loader2,
  Pencil,
  RotateCcw,
  Ruler,
  Send,
  ShieldAlert,
  Star,
  Trash2,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { formatNumber } from "@/lib/utils";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UserAvatar } from "@/components/shared/user-avatar";
import { SchematicPreviewImage } from "@/features/schematics/components/schematic-preview-image";
import { SchematicCardLive } from "@/features/schematics/components/schematic-card-live";
import { SchematicReportDialog } from "@/features/schematics/components/schematic-report-dialog";
import {
  deleteSchematicAction,
  finalizeSchematicUploadAction,
  finalizeSchematicVersionAction,
  inspectPendingSchematicFileAction,
  moderateSchematicAction,
  requestSchematicDownloadAction,
  reserveSchematicVersionAction,
  toggleSchematicFavoriteAction,
  updateSchematicMetadataAction,
} from "@/features/schematics/actions/schematic-actions";
import {
  isValidSchematicFilename,
  SCHEMATIC_MAX_FILE_BYTES,
  SCHEMATIC_MINECRAFT_VERSIONS,
} from "@/features/schematics/schemas/schematic-schemas";
import {
  formatDimensions,
  formatFileSize,
} from "@/features/schematics/utils/formatters";
import type {
  SchematicCategoryItem,
  SchematicDetail,
  SchematicModerationAction,
  SchematicSummary,
} from "@/features/schematics/types/schematic";
import type { StaffRole } from "@/types/auth";

function formatDate(iso: string | null): string {
  if (!iso) return "Pending";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

export function SchematicDetailLiveClient({
  schematic,
  relatedSchematics,
  categories,
  currentUserId,
  staffRole,
}: {
  schematic: SchematicDetail;
  relatedSchematics: SchematicSummary[];
  categories: SchematicCategoryItem[];
  currentUserId: string | null;
  staffRole: StaffRole | null;
}) {
  const router = useRouter();
  const isOwner = Boolean(currentUserId && currentUserId === schematic.author.id);
  const isStaff = Boolean(staffRole);

  const [favorited, setFavorited] = useState(schematic.viewerHasFavorited);
  const [favoriteCount, setFavoriteCount] = useState(schematic.favoriteCount);
  const [downloadCount, setDownloadCount] = useState(schematic.downloadCount);
  const [downloading, setDownloading] = useState(false);
  const [favoriting, setFavoriting] = useState(false);
  const [moderating, setModerating] = useState(false);

  // Author edit metadata state
  const [editingMeta, setEditingMeta] = useState(false);
  const [editTitle, setEditTitle] = useState(schematic.title);
  const [editCategoryId, setEditCategoryId] = useState(schematic.category.id);
  const [editVersion, setEditVersion] = useState(schematic.minecraftVersion);
  const [editDescription, setEditDescription] = useState(schematic.description);
  const [savingMeta, setSavingMeta] = useState(false);

  // Author new version upload state
  const [showVersionForm, setShowVersionForm] = useState(false);
  const [versionLabel, setVersionLabel] = useState("1.1.0");
  const [versionChangelog, setVersionChangelog] = useState("");
  const [versionFile, setVersionFile] = useState<File | null>(null);
  const [uploadingVersion, setUploadingVersion] = useState(false);

  async function handleDownload() {
    if (!currentUserId) {
      toast.info("Please log in to download approved schematics.");
      router.push("/login");
      return;
    }

    setDownloading(true);
    try {
      const res = await requestSchematicDownloadAction(schematic.id);
      if (!res.ok || !res.data) {
        toast.error(res.error ?? "Download is unavailable right now.");
        return;
      }

      setDownloadCount(res.data.downloadCount);
      const link = document.createElement("a");
      link.href = res.data.signedUrl;
      link.download = res.data.filename;
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast.success(`Download started: ${res.data.filename}`);
    } catch {
      toast.error("Unable to generate download link.");
    } finally {
      setDownloading(false);
    }
  }

  async function handleFavorite() {
    if (!currentUserId) {
      toast.info("Log in to bookmark or favorite schematics.");
      router.push("/login");
      return;
    }

    setFavoriting(true);
    try {
      const res = await toggleSchematicFavoriteAction(schematic.id);
      if (!res.ok || !res.data) {
        toast.error(res.error ?? "Unable to update favorite.");
        return;
      }
      setFavorited(res.data.favorited);
      setFavoriteCount((prev) =>
        res.data?.favorited ? prev + 1 : Math.max(0, prev - 1)
      );
    } catch {
      toast.error("Unable to update favorite.");
    } finally {
      setFavoriting(false);
    }
  }

  async function handleSubmitDraft() {
    setSavingMeta(true);
    try {
      const res = await finalizeSchematicUploadAction({
        schematicId: schematic.id,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Unable to submit for review.");
        return;
      }
      toast.success("Submitted to staff review queue.");
      router.refresh();
    } finally {
      setSavingMeta(false);
    }
  }

  async function handleSaveMetadata(e: React.FormEvent) {
    e.preventDefault();
    setSavingMeta(true);
    try {
      const res = await updateSchematicMetadataAction({
        schematicId: schematic.id,
        title: editTitle,
        categoryId: editCategoryId,
        minecraftVersion: editVersion,
        description: editDescription,
        width: schematic.width,
        height: schematic.height,
        length: schematic.length,
        blockCount: schematic.blockCount,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Unable to update metadata.");
        return;
      }
      toast.success("Schematic details updated.");
      setEditingMeta(false);
      router.refresh();
    } finally {
      setSavingMeta(false);
    }
  }

  async function handleDelete() {
    const res = await deleteSchematicAction(schematic.id);
    if (!res.ok) {
      toast.error(res.error ?? "Unable to remove schematic.");
      return;
    }
    toast.success("Schematic removed.");
    router.push("/dashboard");
  }

  async function handleVersionSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!versionFile) {
      toast.error("Select a schematic file first.");
      return;
    }
    const { valid, extension } = isValidSchematicFilename(versionFile.name);
    if (!valid || !extension) {
      toast.error("File must be .schem, .schematic, or .litematic.");
      return;
    }
    if (versionFile.size > SCHEMATIC_MAX_FILE_BYTES) {
      toast.error("File exceeds the 10 MB size limit.");
      return;
    }
    if (!isSupabaseConfigured()) {
      toast.error("Supabase configuration missing.");
      return;
    }

    setUploadingVersion(true);
    try {
      const reserveRes = await reserveSchematicVersionAction({
        schematicId: schematic.id,
        versionLabel,
        changelog: versionChangelog || null,
        fileName: versionFile.name,
        fileFormat: extension,
        fileSize: versionFile.size,
      });
      if (!reserveRes.ok || !reserveRes.data) {
        toast.error(reserveRes.error ?? "Could not reserve version upload.");
        return;
      }

      const supabase = createClient();
      const { error: uploadErr } = await supabase.storage
        .from("schematics")
        .upload(reserveRes.data.filePath, versionFile, {
          upsert: false,
          contentType: versionFile.type || "application/octet-stream",
        });

      if (uploadErr) {
        toast.error(`Storage upload failed: ${uploadErr.message}`);
        return;
      }

      const finalRes = await finalizeSchematicVersionAction({
        versionId: reserveRes.data.versionId,
      });
      if (!finalRes.ok) {
        toast.error(finalRes.error ?? "Could not finalize new version.");
        return;
      }

      toast.success("New file revision submitted for moderator review.");
      setShowVersionForm(false);
      setVersionFile(null);
      setVersionChangelog("");
      router.refresh();
    } finally {
      setUploadingVersion(false);
    }
  }

  async function handleModerate(action: SchematicModerationAction, reason?: string) {
    setModerating(true);
    try {
      const res = await moderateSchematicAction({
        schematicId: schematic.id,
        action,
        reason: reason ?? null,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Moderation action failed.");
        return;
      }
      toast.success(`Schematic ${action} applied.`);
      router.refresh();
    } finally {
      setModerating(false);
    }
  }

  async function handleStaffInspect() {
    const res = await inspectPendingSchematicFileAction(schematic.id);
    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Unable to fetch inspection file.");
      return;
    }
    const link = document.createElement("a");
    link.href = res.data.signedUrl;
    link.download = res.data.filename;
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  const canDownload = schematic.status === "approved";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Schematics", href: "/schematics" },
          { label: schematic.title },
        ]}
      />

      {schematic.status !== "approved" ? (
        <div
          role="status"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#fcd374]/40 bg-[#fcd374]/10 p-4 text-sm text-[#fde68a]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#f1f3f9]">
                Status: {schematic.status.replace("_", " ")}
              </p>
              <p className="text-xs text-[#e7d698]">
                {schematic.rejectionReason
                  ? `Moderation note: ${schematic.rejectionReason}`
                  : "This submission is not publicly listed until approved by Lunex staff."}
              </p>
            </div>
          </div>

          {isOwner && (schematic.status === "draft" || schematic.status === "pending_upload") ? (
            <Button
              type="button"
              size="sm"
              disabled={savingMeta}
              onClick={handleSubmitDraft}
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Submit for Review</span>
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-6">
          <div className="overflow-hidden rounded-lg border border-[#242a3d] bg-[#08090d]">
            <SchematicPreviewImage
              src={schematic.previewUrl}
              alt={`Preview of ${schematic.title}`}
              priority
              sizes="(max-width: 1024px) 100vw, 66vw"
              className="rounded-none border-0"
            />
          </div>

          {/* Title & Description */}
          <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="blue">{schematic.category.name}</Badge>
                <Badge tone="slate">{schematic.fileFormat}</Badge>
                <Badge tone="emerald">MC {schematic.minecraftVersion}</Badge>
                {schematic.isFeatured ? (
                  <Badge tone="violet">
                    <Star className="mr-1 h-3 w-3" aria-hidden="true" />
                    Featured
                  </Badge>
                ) : null}
              </div>

              {isOwner ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setEditingMeta((v) => !v)}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{editingMeta ? "Cancel Edit" : "Edit Info"}</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setShowVersionForm((v) => !v)}
                  >
                    <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>New Version</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={handleDelete}
                    className="text-[#fca5b1] hover:text-[#fca5b1]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </Button>
                </div>
              ) : null}
            </div>

            {editingMeta ? (
              <form onSubmit={handleSaveMetadata} className="space-y-4 border-t border-[#242a3f] pt-4">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-title">Title</Label>
                  <Input
                    id="edit-title"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Category</Label>
                    <Select value={editCategoryId} onValueChange={setEditCategoryId}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Minecraft Version</Label>
                    <Select value={editVersion} onValueChange={setEditVersion}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SCHEMATIC_MINECRAFT_VERSIONS.map((v) => (
                          <SelectItem key={v} value={v}>
                            {v}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-desc">Description</Label>
                  <Textarea
                    id="edit-desc"
                    rows={5}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                  />
                </div>
                <Button type="submit" disabled={savingMeta}>
                  {savingMeta ? "Saving..." : "Save Changes"}
                </Button>
              </form>
            ) : (
              <>
                <h1 className="font-display text-2xl font-bold text-[#f1f3f9] sm:text-3xl">
                  {schematic.title}
                </h1>
                <div className="whitespace-pre-line text-sm leading-relaxed text-[#d9e0f2]">
                  {schematic.description}
                </div>
              </>
            )}

            {showVersionForm && isOwner ? (
              <form
                onSubmit={handleVersionSubmit}
                className="space-y-4 rounded-lg border border-[#2c344f] bg-[#141722] p-4"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[#f1f3f9]">
                  <FilePlus2 className="h-4 w-4 text-[#59a6e8]" aria-hidden="true" />
                  <span>Upload New File Revision (Requires Moderation)</span>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="ver-label">Version Label</Label>
                    <Input
                      id="ver-label"
                      value={versionLabel}
                      onChange={(e) => setVersionLabel(e.target.value)}
                      placeholder="1.1.0"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ver-file">Schematic Binary</Label>
                    <input
                      id="ver-file"
                      type="file"
                      accept=".schem,.schematic,.litematic"
                      onChange={(e) => setVersionFile(e.target.files?.[0] ?? null)}
                      className="block w-full text-xs text-[#d9e0f2]"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ver-changelog">Changelog (optional)</Label>
                  <Textarea
                    id="ver-changelog"
                    rows={2}
                    value={versionChangelog}
                    onChange={(e) => setVersionChangelog(e.target.value)}
                    placeholder="Fixed hopper alignment on layer 3..."
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowVersionForm(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" disabled={uploadingVersion}>
                    {uploadingVersion ? "Uploading..." : "Upload Revision"}
                  </Button>
                </div>
              </form>
            ) : null}
          </div>

          {/* Version History */}
          {schematic.versions.length > 0 ? (
            <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-6 space-y-4">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-[#59a6e8]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-[#f1f3f9]">
                  Version History ({schematic.versions.length})
                </h2>
              </div>
              <ul className="divide-y divide-[#22273a]">
                {schematic.versions.map((ver) => (
                  <li key={ver.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-[#f1f3f9]">
                          v{ver.versionLabel}
                        </span>
                        <Badge
                          tone={
                            ver.status === "approved"
                              ? "emerald"
                              : ver.status === "rejected"
                                ? "rose"
                                : "amber"
                          }
                        >
                          {ver.status.replace("_", " ")}
                        </Badge>
                      </div>
                      <span className="font-mono text-xs text-[#8e98b5]">
                        {ver.fileFormat} · {formatFileSize(ver.fileSize)} ·{" "}
                        {formatDate(ver.createdAt)}
                      </span>
                    </div>
                    {ver.changelog ? (
                      <p className="mt-1 text-xs text-[#adb6cf]">{ver.changelog}</p>
                    ) : null}
                    {ver.rejectionReason ? (
                      <p className="mt-1 text-xs text-[#fca5b1]">
                        Note: {ver.rejectionReason}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        {/* Right Sidebar */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-6 space-y-5">
            <div className="space-y-3">
              <Button
                type="button"
                size="lg"
                disabled={!canDownload || downloading}
                onClick={handleDownload}
                className="w-full"
              >
                {downloading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Preparing Signed URL...</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {canDownload
                        ? `Download ${schematic.fileFormat}`
                        : "Awaiting Approval"}
                    </span>
                  </>
                )}
              </Button>

              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!canDownload || favoriting}
                  onClick={handleFavorite}
                  aria-pressed={favorited}
                  className="min-h-11"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      favorited ? "fill-[#f472b6] text-[#f472b6]" : ""
                    }`}
                    aria-hidden="true"
                  />
                  <span>{favorited ? "Favorited" : "Favorite"}</span>
                </Button>

                {canDownload && currentUserId ? (
                  <SchematicReportDialog schematicId={schematic.id} />
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    disabled
                    className="min-h-11"
                  >
                    Report
                  </Button>
                )}
              </div>
            </div>

            <dl className="divide-y divide-[#22273a] text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#8e98b5]">Creator</dt>
                <dd>
                  <Link
                    href={`/members/${schematic.author.username}`}
                    className="inline-flex items-center gap-2 font-medium text-[#f1f3f9] hover:text-[#a594ff]"
                  >
                    <UserAvatar
                      username={schematic.author.username}
                      displayName={schematic.author.displayName}
                      avatarUrl={schematic.author.avatarUrl}
                      size="sm"
                    />
                    <span>{schematic.author.displayName}</span>
                  </Link>
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#8e98b5]">Minecraft Version</dt>
                <dd className="font-mono text-[#f1f3f9]">
                  {schematic.minecraftVersion}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#8e98b5]">Format & Size</dt>
                <dd className="font-mono text-[#f1f3f9]">
                  {schematic.fileFormat} ({formatFileSize(schematic.fileSize)})
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="inline-flex items-center gap-1.5 text-[#8e98b5]">
                  <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dimensions</span>
                </dt>
                <dd className="font-mono text-[#f1f3f9] tabular-nums">
                  {formatDimensions(
                    schematic.width,
                    schematic.height,
                    schematic.length
                  )}
                </dd>
              </div>
              {schematic.blockCount ? (
                <div className="flex items-center justify-between py-2.5">
                  <dt className="inline-flex items-center gap-1.5 text-[#8e98b5]">
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Block Count</span>
                  </dt>
                  <dd className="font-mono text-[#f1f3f9] tabular-nums">
                    {formatNumber(schematic.blockCount)}
                  </dd>
                </div>
              ) : null}
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#8e98b5]">Downloads</dt>
                <dd className="font-mono font-semibold text-[#59a6e8] tabular-nums">
                  {formatNumber(downloadCount)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#8e98b5]">Favorites</dt>
                <dd className="font-mono text-[#f1f3f9] tabular-nums">
                  {formatNumber(favoriteCount)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#8e98b5]">Published</dt>
                <dd className="text-[#d9e0f2]">
                  {formatDate(schematic.publishedAt ?? schematic.createdAt)}
                </dd>
              </div>
            </dl>
          </div>

          {isStaff ? (
            <div className="rounded-xl border border-[#6552e8]/40 bg-[#151226] p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#c5baff]">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                <span>Staff Controls ({staffRole})</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={moderating}
                  onClick={handleStaffInspect}
                >
                  Inspect Binary
                </Button>
                {schematic.status === "pending_review" ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      disabled={moderating}
                      onClick={() => handleModerate("approve")}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Approve</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={moderating}
                      onClick={() =>
                        handleModerate(
                          "reject",
                          "Does not meet submission checklist."
                        )
                      }
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reject</span>
                    </Button>
                  </>
                ) : null}
                {schematic.status === "approved" ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={moderating}
                      onClick={() =>
                        handleModerate(
                          schematic.isFeatured ? "unfeature" : "feature"
                        )
                      }
                    >
                      <Star className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{schematic.isFeatured ? "Unfeature" : "Feature"}</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={moderating}
                      onClick={() => handleModerate("hide", "Hidden by moderator.")}
                    >
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hide</span>
                    </Button>
                  </>
                ) : null}
                {schematic.status === "hidden" ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={moderating}
                    onClick={() => handleModerate("restore")}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Restore</span>
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}
        </aside>
      </div>

      {/* Related Schematics */}
      {relatedSchematics.length > 0 ? (
        <section
          aria-labelledby="related-schematics-heading"
          className="mt-12 space-y-5 border-t border-[#242a3f] pt-10"
        >
          <h2
            id="related-schematics-heading"
            className="font-display text-xl font-bold text-[#f1f3f9]"
          >
            Related Community Blueprints
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {relatedSchematics.map((item) => (
              <SchematicCardLive key={item.id} schematic={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
