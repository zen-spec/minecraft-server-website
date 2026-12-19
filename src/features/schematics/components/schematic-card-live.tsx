import Link from "next/link";
import { Download, Heart, Star } from "lucide-react";
import { formatCompactNumber } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { SchematicPreviewImage } from "@/features/schematics/components/schematic-preview-image";
import {
  formatDimensions,
  formatFileSize,
} from "@/features/schematics/utils/formatters";
import type { SchematicSummary } from "@/features/schematics/types/schematic";

interface SchematicCardLiveProps {
  schematic: SchematicSummary;
  layout?: "grid" | "list";
  priorityImage?: boolean;
  showStatusBadge?: boolean;
}

function getStatusBadge(status: SchematicSummary["status"]): {
  label: string;
  tone: "emerald" | "amber" | "rose" | "slate" | "violet";
} | null {
  switch (status) {
    case "draft":
      return { label: "Draft", tone: "slate" };
    case "pending_upload":
      return { label: "Upload Incomplete", tone: "amber" };
    case "pending_review":
      return { label: "Pending Review", tone: "amber" };
    case "rejected":
      return { label: "Rejected", tone: "rose" };
    case "hidden":
      return { label: "Hidden", tone: "rose" };
    case "approved":
      return { label: "Approved", tone: "emerald" };
    default:
      return null;
  }
}

export function SchematicCardLive({
  schematic,
  layout = "grid",
  priorityImage = false,
  showStatusBadge = false,
}: SchematicCardLiveProps) {
  const statusMeta = showStatusBadge ? getStatusBadge(schematic.status) : null;
  const dims = formatDimensions(schematic.width, schematic.height, schematic.length);

  if (layout === "list") {
    return (
      <article className="group flex flex-col gap-5 rounded-lg border border-[#242a3d] bg-[#0e1017] p-4 transition-colors hover:border-[#3b4463] hover:bg-[#121520] sm:flex-row sm:items-center">
        <Link
          href={`/schematics/${schematic.slug}`}
          className="relative block w-full shrink-0 sm:w-64"
        >
          <SchematicPreviewImage
            src={schematic.previewUrl}
            alt={`Minecraft build preview of ${schematic.title}`}
            priority={priorityImage}
          />
          <span className="absolute right-2.5 top-2.5 rounded border border-[#2f3954] bg-[#08090d]/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#59a6e8]">
            {schematic.fileFormat}
          </span>
        </Link>

        <div className="flex flex-1 flex-col justify-between gap-3 min-w-0">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="blue">{schematic.category.name}</Badge>
              {statusMeta ? (
                <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
              ) : null}
              {schematic.isFeatured ? (
                <Badge tone="violet">
                  <Star className="mr-1 h-3 w-3" aria-hidden="true" />
                  Featured
                </Badge>
              ) : null}
              <span className="font-mono text-xs text-[#8e98b5]">
                MC {schematic.minecraftVersion}
              </span>
              <span className="font-mono text-xs text-[#8e98b5] tabular-nums">
                {dims}
              </span>
            </div>

            <h3 className="mt-2.5 text-lg font-semibold text-[#f1f3f9]">
              <Link
                href={`/schematics/${schematic.slug}`}
                className="transition-colors hover:text-[#a799ff]"
              >
                {schematic.title}
              </Link>
            </h3>
            <p className="mt-1 text-sm text-[#adb6cf] line-clamp-2">
              {schematic.excerpt}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#22273a] pt-3 text-xs text-[#adb6cf]">
            <Link
              href={`/members/${schematic.author.username}`}
              prefetch={false}
              className="inline-flex items-center gap-2 hover:text-[#f1f3f9]"
            >
              <UserAvatar
                username={schematic.author.username}
                displayName={schematic.author.displayName}
                avatarUrl={schematic.author.avatarUrl}
                size="sm"
              />
              <span className="font-medium text-[#f1f3f9]">
                {schematic.author.displayName}
              </span>
            </Link>

            <div className="flex items-center gap-4 font-mono text-[#f1f3f9] tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Heart
                  className={`h-3.5 w-3.5 ${
                    schematic.viewerHasFavorited
                      ? "fill-[#f472b6] text-[#f472b6]"
                      : "text-[#8e98b5]"
                  }`}
                  aria-hidden="true"
                />
                <span>{formatCompactNumber(schematic.favoriteCount)}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Download className="h-3.5 w-3.5 text-[#59a6e8]" aria-hidden="true" />
                <span>{formatCompactNumber(schematic.downloadCount)}</span>
              </span>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-[#242a3d] bg-[#0e1017] transition-colors hover:border-[#3b4463] hover:bg-[#121520]">
      <Link href={`/schematics/${schematic.slug}`} className="relative block">
        <SchematicPreviewImage
          src={schematic.previewUrl}
          alt={`Minecraft build preview of ${schematic.title}`}
          priority={priorityImage}
          className="rounded-none border-x-0 border-t-0"
        />
        <span className="absolute right-2.5 top-2.5 rounded border border-[#2f3954] bg-[#08090d]/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#59a6e8]">
          {schematic.fileFormat}
        </span>
        {schematic.isFeatured ? (
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded border border-[#6552e8]/60 bg-[#08090d]/90 px-2 py-0.5 text-[11px] font-semibold text-[#c5baff]">
            <Star className="h-3 w-3" aria-hidden="true" />
            Featured
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone="blue">{schematic.category.name}</Badge>
            {statusMeta ? (
              <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
            ) : (
              <span className="font-mono text-xs text-[#8e98b5]">
                MC {schematic.minecraftVersion}
              </span>
            )}
          </div>

          <h3 className="mt-3 text-base font-semibold leading-snug text-[#f1f3f9]">
            <Link
              href={`/schematics/${schematic.slug}`}
              className="transition-colors hover:text-[#a799ff]"
            >
              {schematic.title}
            </Link>
          </h3>

          <p className="mt-1.5 text-sm text-[#adb6cf] line-clamp-2">
            {schematic.excerpt}
          </p>

          <p className="mt-3 font-mono text-xs text-[#8e98b5] tabular-nums">
            {dims} · {formatFileSize(schematic.fileSize)}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#22273a] pt-3 text-xs text-[#adb6cf]">
          <Link
            href={`/members/${schematic.author.username}`}
            prefetch={false}
            className="inline-flex min-w-0 items-center gap-2 hover:text-[#f1f3f9]"
          >
            <UserAvatar
              username={schematic.author.username}
              displayName={schematic.author.displayName}
              avatarUrl={schematic.author.avatarUrl}
              size="sm"
            />
            <span className="truncate font-medium text-[#f1f3f9]">
              {schematic.author.displayName}
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-3 font-mono text-[#f1f3f9] tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Heart
                className={`h-3.5 w-3.5 ${
                  schematic.viewerHasFavorited
                    ? "fill-[#f472b6] text-[#f472b6]"
                    : "text-[#8e98b5]"
                }`}
                aria-hidden="true"
              />
              <span>{formatCompactNumber(schematic.favoriteCount)}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Download className="h-3.5 w-3.5 text-[#59a6e8]" aria-hidden="true" />
              <span>{formatCompactNumber(schematic.downloadCount)}</span>
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
