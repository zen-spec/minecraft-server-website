import Image from "next/image";
import { cn } from "@/lib/utils";

interface SchematicPreviewProps {
  src: string;
  alt: string;
  priority?: boolean;
  className?: string;
  aspectClassName?: string;
}

export function SchematicPreview({
  src,
  alt,
  priority = false,
  className,
  aspectClassName = "aspect-[16/9]",
}: SchematicPreviewProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-md border border-[#262c3f] bg-[#08090d]",
        aspectClassName,
        className
      )}
    >
      <Image
        src={src}
        alt={alt}
        width={960}
        height={540}
        priority={priority}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}
