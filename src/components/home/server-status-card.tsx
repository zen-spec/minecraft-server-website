"use client";

import { useState } from "react";
import { Check, Copy, Server, Users } from "lucide-react";
import { toast } from "sonner";
import type { ServerStatusData } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function ServerStatusCard({ server }: { server: ServerStatusData }) {
  const [copied, setCopied] = useState(false);
  const [selectedEdition, setSelectedEdition] = useState<
    "Java Edition" | "Bedrock Edition"
  >("Java Edition");

  const activeEdition =
    server.editions.find((e) => e.label === selectedEdition) ??
    server.editions[0];

  const addressToCopy = activeEdition.port
    ? `${activeEdition.address}:${activeEdition.port}`
    : activeEdition.address;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(addressToCopy);
      setCopied(true);
      toast.success(`Copied placeholder "${addressToCopy}" to clipboard`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Clipboard access unavailable. Copy the placeholder manually.");
    }
  }

  const hasLiveCounts =
    typeof server.onlinePlayers === "number" &&
    typeof server.maxPlayers === "number" &&
    server.maxPlayers > 0;

  return (
    <div className="relative rounded-lg border border-[#2a3148] bg-[#0e1017] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-[#59a6e8]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#f1f3f9]">
              {server.serverName}
            </h2>
          </div>
          <p className="text-xs text-[#8e98b5]">{server.region}</p>
        </div>

        <Badge tone="amber">
          <span>{server.statusLabel}</span>
        </Badge>
      </div>

      <div
        role="tablist"
        aria-label="Minecraft edition connection details"
        className="mt-5 grid grid-cols-2 gap-1 rounded-md border border-[#242a3d] bg-[#08090d] p-1"
      >
        {server.editions.map((edition) => {
          const active = edition.label === selectedEdition;
          return (
            <button
              key={edition.label}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedEdition(edition.label)}
              className={`min-h-10 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#1a1f2e] text-[#f1f3f9] border border-[#384161]"
                  : "text-[#9ba6c2] hover:text-[#f1f3f9]"
              }`}
            >
              {edition.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 rounded-md border border-[#242a3d] bg-[#141722] p-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8e98b5]">
              Server Address ({activeEdition.label})
            </p>
            <p className="mt-0.5 truncate font-mono text-sm font-medium text-[#59a6e8] tabular-nums">
              {activeEdition.address}
              {activeEdition.port ? ` : ${activeEdition.port}` : ""}
            </p>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleCopy}
            className="shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#59a6e8]" aria-hidden="true" />
                <span>Copy Placeholder</span>
              </>
            )}
          </Button>
        </div>
        <p className="mt-2.5 text-xs text-[#adb6cf]">
          Versions {activeEdition.supportedVersions}. {activeEdition.notes}
        </p>
      </div>

      <div className="mt-4 flex flex-col gap-1.5 rounded-md border border-[#22273a] bg-[#0b0d14] px-3.5 py-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#adb6cf]">
            <Users className="h-3.5 w-3.5 text-[#59a6e8]" aria-hidden="true" />
            <span>Live Player Query</span>
          </span>
          <span className="font-mono font-medium text-[#fcd374] tabular-nums">
            {hasLiveCounts
              ? `${server.onlinePlayers} / ${server.maxPlayers}`
              : "Awaiting live server query"}
          </span>
        </div>
        <p className="text-[11px] text-[#8e98b5]">{server.lastSyncedNote}</p>
      </div>
    </div>
  );
}
