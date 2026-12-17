"use client";

import { useState } from "react";
import Image from "next/image";
import { Boxes } from "lucide-react";
import { cn } from "@/lib/utils";

interface SchematicPreviewImageProps {
  src: string | null;
  alt: string;
  priority?: boolean;
  className?: string;
  aspectClassName?: string;
  sizes?: string;
}

export function SchematicPreviewImage({
  src,
  alt,
  priority = false,
  className,
  aspectClassName = "aspect-[16/9]",
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
}: SchematicPreviewImageProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-md border border-[#262c3f] bg-[#08090d]",
        aspectClassName,
        className
      )}
    >
      {src && !failed ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          onError={() => setFailed(true)}
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_top,_rgba(101,82,232,0.14),_transparent_65%)] p-4 text-center">
          <Boxes className="h-8 w-8 text-[#59a6e8]/80" aria-hidden="true" />
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#8e98b5]">
            No preview image
          </span>
        </div>
      )}
    </div>
  );
}
