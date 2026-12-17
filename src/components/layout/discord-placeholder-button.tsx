"use client";

import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { siteConfig } from "@/data/site-config";

export function DiscordPlaceholderButton() {
  return (
    <button
      type="button"
      onClick={() =>
        toast.info(
          "Discord invite placeholder: set the real URL in src/data/site-config.ts before launch."
        )
      }
      className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#323a54] bg-[#141722] px-3.5 py-2 text-xs font-semibold text-[#f1f3f9] transition-colors hover:border-[#4e5980] hover:bg-[#1a1f2e]"
    >
      <span>{siteConfig.links.discordPlaceholderLabel}</span>
      <ExternalLink className="h-3.5 w-3.5 text-[#59a6e8]" aria-hidden="true" />
    </button>
  );
}
