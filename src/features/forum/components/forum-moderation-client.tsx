"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, EyeOff, FolderCog, ScrollText, ShieldAlert, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  manageCategoryAction,
  moderatePostAction,
  moderateThreadAction,
  reviewReportAction,
} from "@/features/forum/actions/forum-actions";
import type {
  ForumCategoryItem,
  ForumModerationLogItem,
  ForumReportItem,
} from "@/features/forum/types/forum";
import type { StaffRole } from "@/types/auth";

export function ForumModerationClient({
  staffRole,
  reports,
  logs,
  categories,
}: {
  staffRole: StaffRole;
  reports: ForumReportItem[];
  logs: ForumModerationLogItem[];
  categories: ForumCategoryItem[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingCat, setEditingCat] = useState<Record<string, { name: string; description: string; isActive: boolean }>>(
    () =>
      Object.fromEntries(
        categories.map((c) => [
          c.id,
          { name: c.name, description: c.description ?? "", isActive: c.isActive },
        ])
      )
  );

  const canManageCategories = staffRole === "admin" || staffRole === "owner";

  async function handleReview(
    report: ForumReportItem,
    status: "reviewed" | "dismissed" | "action_taken",
    hideTarget = false
  ) {
    setBusyId(report.id);
    try {
      if (hideTarget) {
        if (report.threadId) {
          const modRes = await moderateThreadAction(
            { threadId: report.threadId, action: "hide", reason: report.reason },
            report.threadSlug ?? undefined
          );
          if (!modRes.ok) {
            toast.error(modRes.error ?? "Unable to hide reported thread.");
            return;
          }
        } else if (report.postId) {
          const modRes = await moderatePostAction({
            postId: report.postId,
            action: "hide",
            reason: report.reason,
          });
          if (!modRes.ok) {
            toast.error(modRes.error ?? "Unable to hide reported reply.");
            return;
          }
        }
      }

      const res = await reviewReportAction({
        reportId: report.id,
        status,
        reason: report.reason,
      });

      if (!res.ok) {
        toast.error(res.error ?? "Unable to update report status.");
        return;
      }

      toast.success(`Report marked as ${status.replace("_", " ")}.`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveCategory(categoryId: string) {
    const draft = editingCat[categoryId];
    if (!draft) return;

    setBusyId(categoryId);
    const res = await manageCategoryAction({
      categoryId,
      name: draft.name,
      description: draft.description || null,
      isActive: draft.isActive,
    });
    setBusyId(null);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to update category.");
      return;
    }

    toast.success("Forum category updated.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#2d3550] bg-[#11131c] px-5 py-4">
        <div className="flex items-center gap-3">
          <ShieldAlert className="h-5 w-5 text-[#fcd374]" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[#f1f3f9]">
              Staff Moderation Console
            </p>
            <p className="text-xs text-[#adb6cf]">
              All actions are verified server-side and recorded in append-only audit logs.
            </p>
          </div>
        </div>
        <Badge tone="violet">Role: {staffRole}</Badge>
      </div>

      <Tabs defaultValue="reports">
        <TabsList aria-label="Moderation tools">
          <TabsTrigger value="reports">Reports ({reports.length})</TabsTrigger>
          <TabsTrigger value="logs">Audit Logs ({logs.length})</TabsTrigger>
          {canManageCategories ? (
            <TabsTrigger value="categories">
              Categories ({categories.length})
            </TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="reports" className="space-y-4">
          {reports.length === 0 ? (
            <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-8 text-center text-sm text-[#adb6cf]">
              No member reports submitted yet.
            </div>
          ) : (
            reports.map((report) => (
              <div
                key={report.id}
                className="rounded-xl border border-[#242a3f] bg-[#11131c] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      tone={
                        report.status === "pending"
                          ? "amber"
                          : report.status === "action_taken"
                            ? "rose"
                            : "emerald"
                      }
                    >
                      {report.status}
                    </Badge>
                    <span className="text-sm font-semibold text-[#f1f3f9]">
                      {report.reason}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-[#8e98b5]">
                    Reported by @{report.reporterUsername ?? "member"}
                  </span>
                </div>

                {report.threadTitle ? (
                  <p className="text-xs text-[#adb6cf]">
                    Target thread:{" "}
                    {report.threadSlug ? (
                      <Link
                        href={`/forum/${report.threadSlug}`}
                        className="font-semibold text-[#5eb2ff] hover:underline"
                      >
                        {report.threadTitle}
                      </Link>
                    ) : (
                      report.threadTitle
                    )}
                  </p>
                ) : null}

                {report.postExcerpt ? (
                  <p className="rounded-md border border-[#242a3d] bg-[#0e1017] px-3 py-2 text-xs text-[#d9e0f2]">
                    Reply excerpt: &ldquo;{report.postExcerpt}&rdquo;
                  </p>
                ) : null}

                {report.description ? (
                  <p className="text-xs text-[#c3cbe0]">{report.description}</p>
                ) : null}

                {report.status === "pending" ? (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#242a3f]">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={busyId === report.id}
                      onClick={() => handleReview(report, "reviewed", false)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                      <span>Mark Reviewed</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busyId === report.id}
                      onClick={() => handleReview(report, "dismissed", false)}
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Dismiss</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={busyId === report.id}
                      onClick={() => handleReview(report, "action_taken", true)}
                      className="bg-[#a6364c] hover:bg-[#be4059]"
                    >
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hide Content &amp; Resolve</span>
                    </Button>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </TabsContent>

        <TabsContent value="logs">
          {logs.length === 0 ? (
            <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-8 text-center text-sm text-[#adb6cf]">
              No moderation log entries recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-[#242a3f] rounded-xl border border-[#242a3f] bg-[#11131c]">
              {logs.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-2.5 text-sm">
                    <ScrollText className="h-4 w-4 text-[#a594ff]" aria-hidden="true" />
                    <span className="font-mono text-xs text-[#f1f3f9]">
                      @{entry.moderatorUsername ?? "staff"}
                    </span>
                    <Badge tone="slate">{entry.action}</Badge>
                    {entry.reason ? (
                      <span className="text-xs text-[#adb6cf]">{entry.reason}</span>
                    ) : null}
                  </div>
                  <span className="font-mono text-[11px] text-[#8e98b5]">
                    {new Date(entry.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {canManageCategories ? (
          <TabsContent value="categories" className="space-y-4">
            {categories.map((cat) => {
              const draft = editingCat[cat.id];
              if (!draft) return null;
              return (
                <div
                  key={cat.id}
                  className="rounded-xl border border-[#242a3f] bg-[#11131c] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FolderCog className="h-4 w-4 text-[#5eb2ff]" aria-hidden="true" />
                      <span className="font-mono text-xs text-[#8e98b5]">
                        /{cat.slug}
                      </span>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs text-[#d9e0f2]">
                      <input
                        type="checkbox"
                        checked={draft.isActive}
                        onChange={(e) =>
                          setEditingCat((prev) => ({
                            ...prev,
                            [cat.id]: { ...draft, isActive: e.target.checked },
                          }))
                        }
                        className="h-4 w-4 accent-[#6552e8]"
                      />
                      Active
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor={`cat-name-${cat.id}`}>Name</Label>
                      <Input
                        id={`cat-name-${cat.id}`}
                        value={draft.name}
                        maxLength={50}
                        onChange={(e) =>
                          setEditingCat((prev) => ({
                            ...prev,
                            [cat.id]: { ...draft, name: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`cat-desc-${cat.id}`}>Description</Label>
                      <Input
                        id={`cat-desc-${cat.id}`}
                        value={draft.description}
                        maxLength={300}
                        onChange={(e) =>
                          setEditingCat((prev) => ({
                            ...prev,
                            [cat.id]: { ...draft, description: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      disabled={busyId === cat.id}
                      onClick={() => handleSaveCategory(cat.id)}
                    >
                      {busyId === cat.id ? "Saving..." : "Save Category"}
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
