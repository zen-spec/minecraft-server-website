"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  FileCode2,
  ImagePlus,
  Loader2,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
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
import {
  finalizeSchematicUploadAction,
  reserveSchematicUploadAction,
} from "@/features/schematics/actions/schematic-actions";
import {
  isValidSchematicFilename,
  PREVIEW_ALLOWED_MIME_TYPES,
  PREVIEW_MAX_FILE_BYTES,
  SCHEMATIC_MAX_FILE_BYTES,
  SCHEMATIC_MINECRAFT_VERSIONS,
} from "@/features/schematics/schemas/schematic-schemas";
import { formatFileSize } from "@/features/schematics/utils/formatters";
import type {
  SchematicCategoryItem,
  SchematicFileFormat,
} from "@/features/schematics/types/schematic";

const uploadFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Title must be at least 5 characters.")
    .max(120, "Title cannot exceed 120 characters."),
  categoryId: z.string().uuid("Select a schematic category."),
  minecraftVersion: z.string().trim().min(3, "Select a Minecraft version."),
  width: z.string().optional(),
  height: z.string().optional(),
  length: z.string().optional(),
  blockCount: z.string().optional(),
  description: z
    .string()
    .trim()
    .min(20, "Description must be at least 20 characters.")
    .max(8000, "Description cannot exceed 8,000 characters."),
});

type UploadFormValues = z.infer<typeof uploadFormSchema>;

export function SchematicUploadClient({
  categories,
}: {
  categories: SchematicCategoryItem[];
}) {
  const router = useRouter();
  const [schematicFile, setSchematicFile] = useState<{
    file: File;
    format: SchematicFileFormat;
  } | null>(null);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [previewError, setPreviewError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [progressStage, setProgressStage] = useState<{
    percent: number;
    label: string;
  } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [completedSlug, setCompletedSlug] = useState<{
    slug: string;
    status: string;
  } | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<UploadFormValues>({
    resolver: zodResolver(uploadFormSchema),
    defaultValues: {
      title: "",
      categoryId: categories[0]?.id ?? "",
      minecraftVersion: SCHEMATIC_MINECRAFT_VERSIONS[0],
      width: "",
      height: "",
      length: "",
      blockCount: "",
      description: "",
    },
  });

  function handleSchematicSelect(file: File | undefined) {
    if (!file) return;
    const { valid, extension } = isValidSchematicFilename(file.name);
    if (!valid || !extension) {
      setFileError(
        "Unsupported file extension. Only .schem, .schematic, and .litematic files are accepted."
      );
      setSchematicFile(null);
      return;
    }
    if (file.size <= 0 || file.size > SCHEMATIC_MAX_FILE_BYTES) {
      setFileError(
        `Schematic size must be between 1 byte and ${formatFileSize(SCHEMATIC_MAX_FILE_BYTES)}.`
      );
      setSchematicFile(null);
      return;
    }
    setFileError("");
    setSchematicFile({ file, format: extension });
  }

  function handlePreviewSelect(file: File | undefined) {
    if (!file) {
      setPreviewFile(null);
      setPreviewError("");
      return;
    }
    if (
      !PREVIEW_ALLOWED_MIME_TYPES.includes(
        file.type as (typeof PREVIEW_ALLOWED_MIME_TYPES)[number]
      )
    ) {
      setPreviewError("Preview image must be PNG, JPEG, or WebP (SVG is rejected).");
      setPreviewFile(null);
      return;
    }
    if (file.size <= 0 || file.size > PREVIEW_MAX_FILE_BYTES) {
      setPreviewError(
        `Preview image must not exceed ${formatFileSize(PREVIEW_MAX_FILE_BYTES)}.`
      );
      setPreviewFile(null);
      return;
    }
    setPreviewError("");
    setPreviewFile(file);
  }

  async function processUpload(values: UploadFormValues, saveAsDraft: boolean) {
    setServerError(null);

    if (!schematicFile) {
      setFileError(
        "Select a valid .schem, .schematic, or .litematic file first."
      );
      return;
    }

    if (!isSupabaseConfigured()) {
      setServerError("Supabase public configuration is not available.");
      return;
    }

    try {
      setProgressStage({
        percent: 20,
        label: "Reserving private storage path...",
      });

      const reserveRes = await reserveSchematicUploadAction({
        title: values.title,
        categoryId: values.categoryId,
        minecraftVersion: values.minecraftVersion,
        description: values.description,
        fileName: schematicFile.file.name,
        fileFormat: schematicFile.format,
        fileSize: schematicFile.file.size,
        width: values.width || null,
        height: values.height || null,
        length: values.length || null,
        blockCount: values.blockCount || null,
        previewMimeType: previewFile
          ? (previewFile.type as (typeof PREVIEW_ALLOWED_MIME_TYPES)[number])
          : null,
        previewSize: previewFile ? previewFile.size : null,
        saveAsDraft,
      });

      if (!reserveRes.ok || !reserveRes.data) {
        setProgressStage(null);
        setServerError(
          reserveRes.error ?? "Failed to reserve schematic submission."
        );
        return;
      }

      const reservation = reserveRes.data;
      const supabase = createClient();

      setProgressStage({
        percent: 50,
        label: "Uploading schematic file to private bucket...",
      });

      const contentType =
        schematicFile.file.type &&
        schematicFile.file.type !== ""
          ? schematicFile.file.type
          : "application/octet-stream";

      const { error: uploadErr } = await supabase.storage
        .from("schematics")
        .upload(reservation.filePath, schematicFile.file, {
          upsert: false,
          contentType,
        });

      if (uploadErr) {
        setProgressStage(null);
        setServerError(
          `Private storage upload rejected: ${uploadErr.message}`
        );
        return;
      }

      if (previewFile && reservation.previewPath) {
        setProgressStage({
          percent: 72,
          label: "Uploading build preview image...",
        });
        const { error: prevErr } = await supabase.storage
          .from("schematic_previews")
          .upload(reservation.previewPath, previewFile, {
            upsert: false,
            contentType: previewFile.type,
          });

        if (prevErr) {
          setProgressStage(null);
          setServerError(
            `Preview image upload rejected: ${prevErr.message}`
          );
          return;
        }
      }

      if (saveAsDraft) {
        setProgressStage({ percent: 100, label: "Draft saved." });
        toast.success("Schematic draft saved privately.");
        setCompletedSlug({ slug: reservation.slug, status: "draft" });
        router.refresh();
        return;
      }

      setProgressStage({
        percent: 90,
        label: "Verifying storage object and submitting for moderation...",
      });

      const finalRes = await finalizeSchematicUploadAction({
        schematicId: reservation.schematicId,
      });

      if (!finalRes.ok || !finalRes.data) {
        setProgressStage(null);
        setServerError(
          finalRes.error ?? "Verification failed during finalization."
        );
        return;
      }

      setProgressStage({
        percent: 100,
        label: "Submitted for staff review.",
      });
      toast.success("Schematic uploaded and queued for moderation review.");
      setCompletedSlug({
        slug: finalRes.data.slug,
        status: finalRes.data.status,
      });
      router.refresh();
    } catch {
      setProgressStage(null);
      setServerError("Unexpected upload error. Please try again.");
    }
  }

  if (completedSlug) {
    return (
      <div className="rounded-xl border border-[#2d3550] bg-[#11131c] p-6 sm:p-8 space-y-5">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-[#6ee7b7]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-bold text-[#f1f3f9]">
              {completedSlug.status === "draft"
                ? "Draft Saved to Your Workspace"
                : "Schematic Submitted for Staff Review"}
            </h2>
            <p className="text-sm text-[#adb6cf]">
              {completedSlug.status === "draft"
                ? "Your files are stored privately. Submit for moderation review from your dashboard or submission page whenever ready."
                : "Your schematic binary and preview have been stored privately and verified. It will appear publicly in the archive once approved by a moderator."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href={`/schematics/${completedSlug.slug}`}
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#6552e8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#7563f2]"
          >
            View Submission Status
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#2d3550] bg-[#171a26] px-5 py-2.5 text-sm font-semibold text-[#f1f3f9] hover:bg-[#1f2435]"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const busy = progressStage !== null;

  return (
    <form
      onSubmit={handleSubmit((vals) => processUpload(vals, false))}
      className="space-y-6 rounded-xl border border-[#242a3d] bg-[#0e1017] p-6 sm:p-8"
      noValidate
    >
      <div className="flex items-start gap-3 rounded-lg border border-[#2b3450] bg-[#131726] p-4 text-xs text-[#c7d1eb]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#59a6e8]" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold text-[#f1f3f9]">
            Moderated Private Upload Pipeline
          </p>
          <p>
            Schematics upload directly to a private bucket under a server-generated path. New submissions enter{" "}
            <span className="font-mono text-[#c5baff]">pending_review</span> and require staff approval before public listing or downloads.
          </p>
        </div>
      </div>

      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[#823344] bg-[#211218] p-3.5 text-sm text-[#fca5b1]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      ) : null}

      {/* Schematic File Dropzone */}
      <div className="space-y-2">
        <Label htmlFor="schematic-file-input">
          Schematic File (.schem, .schematic, .litematic, max 10 MB)
        </Label>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleSchematicSelect(e.dataTransfer.files[0]);
          }}
          className={`flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-8 text-center transition-colors ${
            isDragging
              ? "border-[#6552e8] bg-[#6552e8]/10"
              : "border-[#323a54] bg-[#141722]"
          }`}
        >
          <UploadCloud className="h-8 w-8 text-[#59a6e8]" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium text-[#f1f3f9]">
            Drag and drop a schematic file here, or choose from your computer
          </p>
          <p className="mt-1 text-xs text-[#8e98b5]">
            Allowed: .schem, .schematic, .litematic · Up to 10 MB
          </p>

          <label
            htmlFor="schematic-file-input"
            className="mt-4 inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-[#364060] bg-[#1b2030] px-4 py-2 text-xs font-semibold text-[#f1f3f9] hover:bg-[#242b40]"
          >
            Select Schematic File
            <input
              id="schematic-file-input"
              type="file"
              accept=".schem,.schematic,.litematic"
              className="sr-only"
              disabled={busy}
              onChange={(e) => handleSchematicSelect(e.target.files?.[0])}
            />
          </label>

          {schematicFile ? (
            <div className="mt-4 inline-flex items-center gap-2 rounded-md border border-[#343e5d] bg-[#0e1017] px-3 py-1.5 font-mono text-xs text-[#c5baff]">
              <FileCode2 className="h-4 w-4 text-[#59a6e8]" aria-hidden="true" />
              <span>
                {schematicFile.file.name} ({schematicFile.format} ·{" "}
                {formatFileSize(schematicFile.file.size)})
              </span>
            </div>
          ) : null}
        </div>
        {fileError ? (
          <p className="text-xs text-[#fca5b1]" role="alert">
            {fileError}
          </p>
        ) : null}
      </div>

      {/* Title & Category */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="schematic-title">Build Title</Label>
          <Input
            id="schematic-title"
            placeholder="e.g. Chunk-Aligned Copper Iron Foundry"
            disabled={busy}
            {...register("title")}
          />
          {errors.title ? (
            <p className="text-xs text-[#fca5b1]">{errors.title.message}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label>Category</Label>
          <Controller
            name="categoryId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={busy}
              >
                <SelectTrigger aria-label="Schematic category">
                  <SelectValue placeholder="Select category" />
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
            <p className="text-xs text-[#fca5b1]">{errors.categoryId.message}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label>Minecraft Version</Label>
          <Controller
            name="minecraftVersion"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={busy}
              >
                <SelectTrigger aria-label="Minecraft version">
                  <SelectValue placeholder="Select version" />
                </SelectTrigger>
                <SelectContent>
                  {SCHEMATIC_MINECRAFT_VERSIONS.map((ver) => (
                    <SelectItem key={ver} value={ver}>
                      Minecraft {ver}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </div>

      {/* Optional Dimensions & Block Count */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="dim-width">Width (X)</Label>
          <Input
            id="dim-width"
            type="number"
            min={1}
            max={1024}
            placeholder="e.g. 24"
            disabled={busy}
            {...register("width")}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dim-height">Height (Y)</Label>
          <Input
            id="dim-height"
            type="number"
            min={1}
            max={512}
            placeholder="e.g. 18"
            disabled={busy}
            {...register("height")}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dim-length">Length (Z)</Label>
          <Input
            id="dim-length"
            type="number"
            min={1}
            max={1024}
            placeholder="e.g. 24"
            disabled={busy}
            {...register("length")}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dim-blocks">Block Count</Label>
          <Input
            id="dim-blocks"
            type="number"
            min={1}
            max={100000000}
            placeholder="e.g. 3420"
            disabled={busy}
            {...register("blockCount")}
          />
        </div>
      </div>

      {/* Preview Image */}
      <div className="space-y-2">
        <Label htmlFor="preview-image-input">
          Optional Preview Screenshot (PNG, JPEG, or WebP, max 5 MB)
        </Label>
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#2d3550] bg-[#141722] p-3">
          <ImagePlus className="h-5 w-5 text-[#8e98b5]" aria-hidden="true" />
          <input
            id="preview-image-input"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={busy}
            onChange={(e) => handlePreviewSelect(e.target.files?.[0])}
            className="text-xs text-[#d9e0f2] file:mr-3 file:rounded-md file:border file:border-[#343d5a] file:bg-[#1b2030] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#f1f3f9]"
          />
          {previewFile ? (
            <span className="font-mono text-xs text-[#6ee7b7]">
              {previewFile.name} ({formatFileSize(previewFile.size)})
            </span>
          ) : null}
        </div>
        {previewError ? (
          <p className="text-xs text-[#fca5b1]" role="alert">
            {previewError}
          </p>
        ) : null}
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="schematic-description">
          Build Notes, Mechanics & Usage Instructions
        </Label>
        <Textarea
          id="schematic-description"
          rows={6}
          placeholder="Explain placement direction, chunk alignment, survival material requirements, or entity-limit notes..."
          disabled={busy}
          {...register("description")}
        />
        {errors.description ? (
          <p className="text-xs text-[#fca5b1]">{errors.description.message}</p>
        ) : null}
      </div>

      {/* Progress UI */}
      {progressStage ? (
        <div className="space-y-2 rounded-lg border border-[#2f3954] bg-[#141722] p-4">
          <div className="flex items-center justify-between text-xs text-[#d9e0f2]">
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#a594ff]" aria-hidden="true" />
              {progressStage.label}
            </span>
            <span className="font-mono tabular-nums">{progressStage.percent}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#0b0d14]">
            <div
              style={{ width: `${progressStage.percent}%` }}
              className="h-full bg-[#6552e8] transition-all duration-300"
            />
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#202638] pt-5">
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={handleSubmit((vals) => processUpload(vals, true))}
        >
          Save as Draft
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? "Uploading..." : "Upload & Submit for Review"}
        </Button>
      </div>
    </form>
  );
}
