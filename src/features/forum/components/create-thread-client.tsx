"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, Loader2, PenLine } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { z } from "zod";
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
import { Button } from "@/components/ui/button";
import { ForumCategoryBadge } from "@/features/forum/components/forum-category-badge";
import { createThreadSchema } from "@/features/forum/schemas/forum-schemas";
import { createThreadAction } from "@/features/forum/actions/forum-actions";
import { SafeMarkdown } from "@/features/forum/utils/safe-markdown";
import type { ForumCategoryItem } from "@/features/forum/types/forum";

type CreateThreadFormValues = z.infer<typeof createThreadSchema>;

export function CreateThreadClient({
  categories,
}: {
  categories: ForumCategoryItem[];
}) {
  const router = useRouter();
  const [previewMode, setPreviewMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm<CreateThreadFormValues>({
    resolver: zodResolver(createThreadSchema),
    defaultValues: {
      title: "",
      categoryId: categories[0]?.id ?? "",
      content: "",
    },
  });

  const watched = watch();
  const selectedCategory = categories.find((c) => c.id === watched.categoryId);

  async function onSubmit(values: CreateThreadFormValues) {
    setServerError(null);
    setSubmitting(true);
    try {
      const result = await createThreadAction(values);
      if (!result.ok || !result.data) {
        if (result.fieldErrors) {
          for (const [field, msg] of Object.entries(result.fieldErrors)) {
            if (field in values) {
              setError(field as keyof CreateThreadFormValues, { message: msg });
            }
          }
        }
        setServerError(result.error ?? "Unable to publish discussion.");
        return;
      }

      toast.success("Discussion published.");
      router.push(`/forum/${result.data.slug}`);
      router.refresh();
    } catch {
      setServerError("Network error while publishing your discussion.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Thread editor mode"
          className="inline-flex rounded-lg border border-[#242a3d] bg-[#0e1017] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!previewMode}
            onClick={() => setPreviewMode(false)}
            className={`inline-flex min-h-10 items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              !previewMode
                ? "bg-[#6552e8] text-white"
                : "text-[#adb6cf] hover:text-[#f1f3f9]"
            }`}
          >
            <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Write</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={previewMode}
            onClick={() => setPreviewMode(true)}
            className={`inline-flex min-h-10 items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              previewMode
                ? "bg-[#6552e8] text-white"
                : "text-[#adb6cf] hover:text-[#f1f3f9]"
            }`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Preview</span>
          </button>
        </div>

        <Link
          href="/forum"
          className="text-xs font-medium text-[#adb6cf] hover:text-[#f1f3f9]"
        >
          Cancel
        </Link>
      </div>

      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#823344] bg-[#211218] px-4 py-3 text-sm text-[#fca5b1]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      ) : null}

      {previewMode ? (
        <div className="rounded-lg border border-[#242a3d] bg-[#0e1017] p-6 sm:p-8 space-y-4">
          {selectedCategory ? (
            <ForumCategoryBadge category={selectedCategory} />
          ) : null}
          <h2 className="font-display text-2xl font-bold text-[#f1f3f9]">
            {watched.title.trim() || "Untitled Discussion Preview"}
          </h2>
          {watched.content.trim() ? (
            <SafeMarkdown content={watched.content} />
          ) : (
            <p className="text-sm text-[#8e98b5]">
              Start writing Markdown in the Write tab to preview your discussion.
            </p>
          )}
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className={
          previewMode
            ? "hidden"
            : "rounded-lg border border-[#242a3d] bg-[#0e1017] p-6 sm:p-8 space-y-5"
        }
      >
        <div className="space-y-2">
          <Label htmlFor="thread-title">Thread Title</Label>
          <Input
            id="thread-title"
            maxLength={120}
            placeholder="e.g., Chunk-aligned villager trading hall layout for 1.21.4"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "thread-title-error" : undefined}
            {...register("title")}
          />
          {errors.title ? (
            <p id="thread-title-error" role="alert" className="text-xs text-[#fca5b1]">
              {errors.title.message}
            </p>
          ) : (
            <p className="text-xs text-[#8e98b5]">8 to 120 characters.</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="thread-category-trigger">Category</Label>
          <Controller
            control={control}
            name="categoryId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="thread-category-trigger">
                  <SelectValue placeholder="Choose a forum category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.categoryId ? (
            <p role="alert" className="text-xs text-[#fca5b1]">
              {errors.categoryId.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="thread-content">Content (Markdown supported, raw HTML disabled)</Label>
          <Textarea
            id="thread-content"
            rows={10}
            maxLength={10000}
            placeholder="Explain your setup, coordinates, Minecraft version, or question in detail..."
            aria-invalid={Boolean(errors.content)}
            aria-describedby={errors.content ? "thread-content-error" : undefined}
            {...register("content")}
          />
          <div className="flex items-center justify-between text-xs text-[#8e98b5]">
            <span>
              {errors.content ? (
                <span id="thread-content-error" role="alert" className="text-[#fca5b1]">
                  {errors.content.message}
                </span>
              ) : (
                "Supports headings, bold/italic, lists, quotes, code blocks, and https:// links."
              )}
            </span>
            <span className="tabular-nums">{watched.content.length}/10000</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={() => setPreviewMode(true)}>
            Preview Markdown
          </Button>
          <Button type="submit" disabled={submitting} className="min-h-11 px-6">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Publishing...</span>
              </>
            ) : (
              <span>Publish Discussion</span>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
