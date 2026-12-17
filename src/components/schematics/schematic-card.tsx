import Link from "next/link";
import { Download } from "lucide-react";
import type { SchematicItem } from "@/types";
import { schematicCategories } from "@/data/categories";
import { getMemberByUsername } from "@/data/members";
import { formatCompactNumber } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { SchematicPreview } from "@/components/schematics/schematic-preview";

interface SchematicCardProps {
  schematic: SchematicItem;
  layout?: "grid" | "list";
  priorityImage?: boolean;
}

export function SchematicCard({
  schematic,
  layout = "grid",
  priorityImage = false,
}: SchematicCardProps) {
  const author = getMemberByUsername(schematic.authorUsername);
  const category = schematicCategories.find((c) => c.slug === schematic.category);

  if (layout === "list") {
    return (
      <article className="group flex flex-col gap-5 rounded-lg border border-[#242a3d] bg-[#0e1017] p-4 transition-colors hover:border-[#3b4463] hover:bg-[#121520] sm:flex-row sm:items-center">
        <Link
          href={`/schematics/${schematic.slug}`}
          className="relative block w-full shrink-0 sm:w-64"
        >
          <SchematicPreview
            src={schematic.previewImage}
            alt={`Minecraft build preview of ${schematic.title}`}
            priority={priorityImage}
          />
          <span className="absolute right-2.5 top-2.5 rounded border border-[#2f3954] bg-[#08090d]/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#59a6e8]">
            {schematic.fileType}
          </span>
        </Link>

        <div className="flex flex-1 flex-col justify-between gap-3 min-w-0">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={category?.accentTone ?? "slate"}>
                {category?.name ?? schematic.category}
              </Badge>
              <span className="font-mono text-xs text-[#8e98b5]">
                MC {schematic.minecraftVersion}
              </span>
              <span className="font-mono text-xs text-[#8e98b5] tabular-nums">
                {schematic.dimensions} blocks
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
              {schematic.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#22273a] pt-3 text-xs text-[#adb6cf]">
            <Link
              href={`/members/${author.username}`}
              className="inline-flex items-center gap-2 hover:text-[#f1f3f9]"
            >
              <UserAvatar
                username={author.username}
                displayName={author.displayName}
                color={author.avatarColor}
                size="sm"
              />
              <span className="font-medium text-[#f1f3f9]">{author.displayName}</span>
            </Link>

            <span className="inline-flex items-center gap-1.5 font-mono text-[#f1f3f9] tabular-nums">
              <Download className="h-3.5 w-3.5 text-[#59a6e8]" aria-hidden="true" />
              <span>{formatCompactNumber(schematic.downloads)} downloads (sample)</span>
            </span>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-[#242a3d] bg-[#0e1017] transition-colors hover:border-[#3b4463] hover:bg-[#121520]">
      <Link href={`/schematics/${schematic.slug}`} className="relative block">
        <SchematicPreview
          src={schematic.previewImage}
          alt={`Minecraft build preview of ${schematic.title}`}
          priority={priorityImage}
          className="rounded-none border-x-0 border-t-0"
        />
        <span className="absolute right-3 top-3 rounded border border-[#2f3954] bg-[#08090d]/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#59a6e8]">
          {schematic.fileType}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone={category?.accentTone ?? "slate"}>
            {category?.name ?? schematic.category}
          </Badge>
          <span className="font-mono text-xs text-[#8e98b5]">
            MC {schematic.minecraftVersion}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-semibold leading-snug text-[#f1f3f9]">
          <Link
            href={`/schematics/${schematic.slug}`}
            className="transition-colors hover:text-[#a799ff]"
          >
            {schematic.title}
          </Link>
        </h3>

        <p className="mt-1.5 text-sm text-[#adb6cf] line-clamp-2 flex-1">
          {schematic.summary}
        </p>

        <dl className="mt-4 grid grid-cols-2 gap-2 rounded-md border border-[#22273a] bg-[#141722] px-3 py-2 text-xs">
          <div>
            <dt className="text-[10px] uppercase tracking-wider text-[#8e98b5]">
              Dimensions
            </dt>
            <dd className="mt-0.5 font-mono text-[#f1f3f9] tabular-nums">
              {schematic.dimensions}
            </dd>
          </div>
          <div className="text-right">
            <dt className="text-[10px] uppercase tracking-wider text-[#8e98b5]">
              Downloads (Sample)
            </dt>
            <dd className="mt-0.5 inline-flex items-center gap-1 font-mono text-[#f1f3f9] tabular-nums">
              <Download className="h-3 w-3 text-[#59a6e8]" aria-hidden="true" />
              <span>{formatCompactNumber(schematic.downloads)}</span>
            </dd>
          </div>
        </dl>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#22273a] pt-3 text-xs">
          <Link
            href={`/members/${author.username}`}
            className="inline-flex items-center gap-2 text-[#adb6cf] hover:text-[#f1f3f9] min-w-0"
          >
            <UserAvatar
              username={author.username}
              displayName={author.displayName}
              color={author.avatarColor}
              size="sm"
            />
            <span className="truncate font-medium text-[#f1f3f9]">
              {author.displayName}
            </span>
          </Link>
          <span className="font-mono text-[#8e98b5]">
            {schematic.fileSizeKb} KB
          </span>
        </div>
      </div>
    </article>
  );
}
