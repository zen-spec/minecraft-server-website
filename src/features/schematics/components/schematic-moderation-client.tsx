"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Download,
  EyeOff,
  FolderCog,
  GitBranch,
  RotateCcw,
  ScrollText,
  ShieldAlert,
  Star,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SchematicPreviewImage } from "@/features/schematics/components/schematic-preview-image";
import {
  inspectPendingSchematicFileAction,
  manageSchematicCategoryAction,
  moderateSchematicAction,
  moderateSchematicVersionAction,
  reviewSchematicReportAction,
} from "@/features/schematics/actions/schematic-actions";
import { formatFileSize } from "@/features/schematics/utils/formatters";
import type {
  SchematicCategoryItem,
  SchematicModerationAction,
  SchematicModerationLogItem,
  SchematicReportItem,
  SchematicSummary,
  SchematicVersionItem,
} from "@/features/schematics/types/schematic";
import type { StaffRole } from "@/types/auth";

export function SchematicModerationClient({
  staffRole,
  schematics,
  pendingVersions,
  reports,
  logs,
  categories,
}: {
  staffRole: StaffRole;
  schematics: SchematicSummary[];
  pendingVersions: Array<
    SchematicVersionItem & { schematicTitle: string; schematicSlug: string }
  >;
  reports: SchematicReportItem[];
  logs: SchematicModerationLogItem[];
  categories: SchematicCategoryItem[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [editingCat, setEditingCat] = useState<
    Record<string, { name: string; description: string; isActive: boolean }>
  >(() =>
    Object.fromEntries(
      categories.map((c) => [
        c.id,
        {
          name: c.name,
          description: c.description ?? "",
          isActive: c.isActive,
        },
      ])
    )
  );

  const canManageCategories = staffRole === "admin" || staffRole === "owner";
  const pendingQueue = schematics.filter((s) => s.status === "pending_review");
  const catalogItems = schematics.filter((s) => s.status !== "pending_review");
  const pendingReportsCount = reports.filter((r) => r.status === "pending").length;

  async function handleSchematicMod(
    schematicId: string,
    action: SchematicModerationAction,
    reason?: string
  ) {
    setBusyId(schematicId);
    try {
      const res = await moderateSchematicAction({
        schematicId,
        action,
        reason: reason?.trim() || null,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Moderation failed.");
        return;
      }
      toast.success(`Schematic ${action} completed.`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleInspect(schematicId: string) {
    setBusyId(schematicId);
    try {
      const res = await inspectPendingSchematicFileAction(schematicId);
      if (!res.ok || !res.data) {
        toast.error(res.error ?? "Unable to sign inspection file.");
        return;
      }
      const link = document.createElement("a");
      link.href = res.data.signedUrl;
      link.download = res.data.filename;
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } finally {
      setBusyId(null);
    }
  }

  async function handleVersionMod(
    versionId: string,
    action: "approve" | "reject",
    reason?: string
  ) {
    setBusyId(versionId);
    try {
      const res = await moderateSchematicVersionAction({
        versionId,
        action,
        reason: reason?.trim() || null,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Version moderation failed.");
        return;
      }
      toast.success(`Version ${action}d.`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleReportReview(
    reportId: string,
    status: "reviewed" | "dismissed" | "action_taken"
  ) {
    setBusyId(reportId);
    try {
      const res = await reviewSchematicReportAction({
        reportId,
        status,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Unable to update report.");
        return;
      }
      toast.success(`Report marked ${status.replace("_", " ")}.`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveCategory(categoryId: string) {
    const draft = editingCat[categoryId];
    if (!draft) return;
    setBusyId(categoryId);
    try {
      const res = await manageSchematicCategoryAction({
        categoryId,
        name: draft.name,
        description: draft.description || null,
        isActive: draft.isActive,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Unable to save category.");
        return;
      }
      toast.success("Schematic category updated.");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#2d3550] bg-[#11131c] p-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-xl font-bold text-[#f1f3f9]">
              Schematic Moderation Portal
            </h2>
            <Badge tone="violet">{staffRole}</Badge>
          </div>
          <p className="text-xs text-[#adb6cf]">
            Inspect uploaded files safely before publishing, review new version updates, handle reports, and audit logs.
          </p>
        </div>

        <Link
          href="/schematics"
          className="inline-flex min-h-10 items-center rounded-lg border border-[#2d3550] bg-[#171a26] px-4 py-2 text-xs font-semibold text-[#f1f3f9] hover:bg-[#1f2435]"
        >
          Back to Library
        </Link>
      </div>

      <Tabs defaultValue="pending">
        <TabsList aria-label="Schematic moderation sections" className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="pending">
            Pending Review ({pendingQueue.length})
          </TabsTrigger>
          <TabsTrigger value="versions">
            Versions ({pendingVersions.length})
          </TabsTrigger>
          <TabsTrigger value="catalog">
            Catalog ({catalogItems.length})
          </TabsTrigger>
          <TabsTrigger value="reports">
            Reports ({pendingReportsCount} pending)
          </TabsTrigger>
          <TabsTrigger value="logs">Logs ({logs.length})</TabsTrigger>
          {canManageCategories ? (
            <TabsTrigger value="categories">Categories</TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          {pendingQueue.length === 0 ? (
            <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-8 text-center text-sm text-[#8e98b5]">
              No schematic submissions awaiting review right now.
            </div>
          ) : (
            pendingQueue.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-1 gap-5 rounded-xl border border-[#242a3f] bg-[#11131c] p-5 md:grid-cols-12"
              >
                <div className="md:col-span-4">
                  <SchematicPreviewImage
                    src={item.previewUrl}
                    alt={`Preview of ${item.title}`}
                  />
                </div>
                <div className="md:col-span-8 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="amber">pending review</Badge>
                      <Badge tone="blue">{item.category.name}</Badge>
                      <span className="font-mono text-xs text-[#8e98b5]">
                        {item.fileFormat} · {formatFileSize(item.fileSize)} · MC{" "}
                        {item.minecraftVersion}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-[#f1f3f9]">
                      <Link
                        href={`/schematics/${item.slug}`}
                        className="hover:text-[#a594ff]"
                      >
                        {item.title}
                      </Link>
                    </h3>
                    <p className="text-xs text-[#8e98b5]">
                      Submitted by @{item.author.username}
                    </p>
                    <p className="text-sm text-[#d9e0f2] line-clamp-3">
                      {item.excerpt}
                    </p>
                  </div>

                  <div className="space-y-3 border-t border-[#22273a] pt-3">
                    <Input
                      value={rejectReasons[item.id] ?? ""}
                      onChange={(e) =>
                        setRejectReasons((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      placeholder="Rejection note (required if rejecting)..."
                      className="bg-[#141722]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === item.id}
                        onClick={() => handleInspect(item.id)}
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Inspect File</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === item.id}
                        onClick={() => handleSchematicMod(item.id, "approve")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Approve & Publish</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === item.id}
                        onClick={() =>
                          handleSchematicMod(
                            item.id,
                            "reject",
                            rejectReasons[item.id] ||
                              "Did not pass submission requirements."
                          )
                        }
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reject</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </TabsContent>

        <TabsContent value="versions" className="space-y-4">
          {pendingVersions.length === 0 ? (
            <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-8 text-center text-sm text-[#8e98b5]">
              No pending schematic file updates.
            </div>
          ) : (
            pendingVersions.map((ver) => (
              <div
                key={ver.id}
                className="flex flex-col gap-4 rounded-xl border border-[#242a3f] bg-[#11131c] p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <GitBranch className="h-4 w-4 text-[#59a6e8]" aria-hidden="true" />
                    <Link
                      href={`/schematics/${ver.schematicSlug}`}
                      className="text-sm font-semibold text-[#f1f3f9] hover:text-[#a594ff]"
                    >
                      {ver.schematicTitle} (v{ver.versionLabel})
                    </Link>
                  </div>
                  <p className="text-xs text-[#8e98b5]">
                    {ver.fileFormat} · {formatFileSize(ver.fileSize)}
                  </p>
                  {ver.changelog ? (
                    <p className="text-xs text-[#d9e0f2]">{ver.changelog}</p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={busyId === ver.id}
                    onClick={() => handleVersionMod(ver.id, "approve")}
                  >
                    Approve Update
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busyId === ver.id}
                    onClick={() =>
                      handleVersionMod(
                        ver.id,
                        "reject",
                        "Revision failed inspection."
                      )
                    }
                  >
                    Reject
                  </Button>
                </div>
              </div>
            ))
          )}
        </TabsContent>

        <TabsContent value="catalog" className="space-y-3">
          {catalogItems.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 rounded-xl border border-[#242a3f] bg-[#11131c] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    tone={
                      item.status === "approved"
                        ? "emerald"
                        : item.status === "hidden"
                          ? "amber"
                          : "rose"
                    }
                  >
                    {item.status}
                  </Badge>
                  {item.isFeatured ? <Badge tone="violet">Featured</Badge> : null}
                  <Link
                    href={`/schematics/${item.slug}`}
                    className="text-sm font-semibold text-[#f1f3f9] hover:text-[#a594ff]"
                  >
                    {item.title}
                  </Link>
                </div>
                <p className="text-xs text-[#8e98b5]">
                  @{item.author.username} · {item.downloadCount} downloads ·{" "}
                  {item.favoriteCount} favorites
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {item.status === "approved" ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyId === item.id}
                      onClick={() =>
                        handleSchematicMod(
                          item.id,
                          item.isFeatured ? "unfeature" : "feature"
                        )
                      }
                    >
                      <Star className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{item.isFeatured ? "Unfeature" : "Feature"}</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyId === item.id}
                      onClick={() =>
                        handleSchematicMod(item.id, "hide", "Hidden by staff.")
                      }
                    >
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hide</span>
                    </Button>
                  </>
                ) : null}
                {item.status === "hidden" ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={busyId === item.id}
                    onClick={() => handleSchematicMod(item.id, "restore")}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Restore</span>
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          {reports.length === 0 ? (
            <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-8 text-center text-sm text-[#8e98b5]">
              No schematic reports submitted yet.
            </div>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-col gap-3 rounded-xl border border-[#242a3f] bg-[#11131c] p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-[#fcd374]" aria-hidden="true" />
                    <Badge
                      tone={
                        rep.status === "pending"
                          ? "amber"
                          : rep.status === "dismissed"
                            ? "slate"
                            : "emerald"
                      }
                    >
                      {rep.status}
                    </Badge>
                    <span className="text-sm font-semibold text-[#f1f3f9]">
                      {rep.reason}
                    </span>
                  </div>
                  <p className="text-xs text-[#8e98b5]">
                    Target:{" "}
                    <Link
                      href={`/schematics/${rep.schematicSlug}`}
                      className="text-[#59a6e8] hover:underline"
                    >
                      {rep.schematicTitle}
                    </Link>{" "}
                    · Reporter: @{rep.reporterUsername}
                  </p>
                  {rep.description ? (
                    <p className="text-xs text-[#d9e0f2]">{rep.description}</p>
                  ) : null}
                </div>

                {rep.status === "pending" ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyId === rep.id}
                      onClick={() => handleReportReview(rep.id, "reviewed")}
                    >
                      Mark Reviewed
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyId === rep.id}
                      onClick={() => handleReportReview(rep.id, "dismissed")}
                    >
                      Dismiss
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={busyId === rep.id}
                      onClick={() => handleReportReview(rep.id, "action_taken")}
                    >
                      Action Taken
                    </Button>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </TabsContent>

        <TabsContent value="logs" className="space-y-3">
          {logs.length === 0 ? (
            <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-8 text-center text-sm text-[#8e98b5]">
              No schematic moderation actions recorded yet.
            </div>
          ) : (
            <div className="rounded-xl border border-[#242a3f] bg-[#11131c] divide-y divide-[#22273a]">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <ScrollText className="h-4 w-4 text-[#8e98b5]" aria-hidden="true" />
                    <span className="font-mono font-semibold text-[#c5baff]">
                      @{log.moderatorUsername}
                    </span>
                    <Badge tone="slate">{log.action}</Badge>
                    <Link
                      href={`/schematics/${log.schematicSlug}`}
                      className="font-medium text-[#f1f3f9] hover:text-[#a594ff]"
                    >
                      {log.schematicTitle}
                    </Link>
                    {log.reason ? (
                      <span className="text-[#adb6cf]">Note: {log.reason}</span>
                    ) : null}
                  </div>
                  <span className="text-[#8e98b5]">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {canManageCategories ? (
          <TabsContent value="categories" className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#f1f3f9]">
              <FolderCog className="h-4 w-4 text-[#a594ff]" aria-hidden="true" />
              <span>Schematic Categories (Admin / Owner)</span>
            </div>
            {categories.map((cat) => {
              const draft = editingCat[cat.id];
              return (
                <div
                  key={cat.id}
                  className="grid grid-cols-1 gap-4 rounded-xl border border-[#242a3f] bg-[#11131c] p-5 md:grid-cols-12 md:items-end"
                >
                  <div className="space-y-1.5 md:col-span-3">
                    <Label htmlFor={`cat-name-${cat.id}`}>Name</Label>
                    <Input
                      id={`cat-name-${cat.id}`}
                      value={draft?.name ?? cat.name}
                      onChange={(e) =>
                        setEditingCat((prev) => ({
                          ...prev,
                          [cat.id]: { ...draft, name: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5 md:col-span-6">
                    <Label htmlFor={`cat-desc-${cat.id}`}>Description</Label>
                    <Input
                      id={`cat-desc-${cat.id}`}
                      value={draft?.description ?? ""}
                      onChange={(e) =>
                        setEditingCat((prev) => ({
                          ...prev,
                          [cat.id]: { ...draft, description: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 md:col-span-3">
                    <label className="inline-flex items-center gap-2 text-xs text-[#d9e0f2]">
                      <input
                        type="checkbox"
                        checked={draft?.isActive ?? true}
                        onChange={(e) =>
                          setEditingCat((prev) => ({
                            ...prev,
                            [cat.id]: { ...draft, isActive: e.target.checked },
                          }))
                        }
                      />
                      <span>Active</span>
                    </label>
                    <Button
                      type="button"
                      size="sm"
                      disabled={busyId === cat.id}
                      onClick={() => handleSaveCategory(cat.id)}
                    >
                      Save
                    </Button>
                  </div>
                </div>
              );
            })}
          </TabsContent>
        ) : null}
      </Tabs>
    </div>
  );
}
