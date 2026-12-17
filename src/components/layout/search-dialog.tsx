"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FileCode2, BookOpen, MessageSquare, Search, User } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { discussionsMock } from "@/data/discussions";
import { schematicsMock } from "@/data/schematics";
import { wikiArticlesMock } from "@/data/wiki";
import { membersMock } from "@/data/members";

interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  const normalized = query.trim().toLowerCase();

  const results = useMemo(() => {
    const matchText = (text: string) =>
      !normalized || text.toLowerCase().includes(normalized);

    const discussions = discussionsMock
      .filter((d) => matchText(d.title) || matchText(d.excerpt))
      .slice(0, 3);
    const schematics = schematicsMock
      .filter((s) => matchText(s.title) || matchText(s.summary))
      .slice(0, 3);
    const wiki = wikiArticlesMock
      .filter((w) => matchText(w.title) || matchText(w.summary))
      .slice(0, 3);
    const members = membersMock
      .filter(
        (m) =>
          matchText(m.username) ||
          matchText(m.minecraftIgn) ||
          matchText(m.displayName)
      )
      .slice(0, 2);

    return { discussions, schematics, wiki, members };
  }, [normalized]);

  const hasAny =
    results.discussions.length > 0 ||
    results.schematics.length > 0 ||
    results.wiki.length > 0 ||
    results.members.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden">
        <DialogHeader className="border-b border-[#242a3f] px-5 pt-5 pb-4">
          <DialogTitle>Search Lunex Community</DialogTitle>
          <DialogDescription>
            Find discussions, schematics, wiki articles, or player profiles from sample portal data.
          </DialogDescription>
          <div className="relative mt-3">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e98b5]"
              aria-hidden="true"
            />
            <label htmlFor="global-portal-search" className="sr-only">
              Search portal content
            </label>
            <Input
              id="global-portal-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type a build, topic, Minecraft IGN, or guide..."
              className="pl-10"
              autoFocus
            />
          </div>
        </DialogHeader>

        <div className="max-h-[60dvh] overflow-y-auto p-5 space-y-5">
          {!hasAny ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-[#f1f3f9]">
                No matches for &ldquo;{query}&rdquo;
              </p>
              <p className="mt-1 text-xs text-[#8e98b5]">
                Try keywords like iron farm, harbor, bedrock, or Nether hub.
              </p>
            </div>
          ) : (
            <>
              {results.schematics.length > 0 ? (
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#8e98b5]">
                    Schematics
                  </h3>
                  <ul className="space-y-1">
                    {results.schematics.map((item) => (
                      <li key={item.id}>
                        <Link
                          href={`/schematics/${item.slug}`}
                          onClick={() => onOpenChange(false)}
                          className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-[#171a26]"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <FileCode2
                              className="h-4 w-4 shrink-0 text-[#a594ff]"
                              aria-hidden="true"
                            />
                            <span className="truncate font-medium text-[#f1f3f9]">
                              {item.title}
                            </span>
                          </span>
                          <span className="shrink-0 font-mono text-xs text-[#8e98b5]">
                            {item.fileType}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {results.discussions.length > 0 ? (
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#8e98b5]">
                    Forum Discussions
                  </h3>
                  <ul className="space-y-1">
                    {results.discussions.map((item) => (
                      <li key={item.id}>
                        <Link
                          href={`/forum/${item.slug}`}
                          onClick={() => onOpenChange(false)}
                          className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-[#171a26]"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <MessageSquare
                              className="h-4 w-4 shrink-0 text-[#5eb2ff]"
                              aria-hidden="true"
                            />
                            <span className="truncate font-medium text-[#f1f3f9]">
                              {item.title}
                            </span>
                          </span>
                          <span className="shrink-0 text-xs text-[#8e98b5]">
                            {item.replyCount} replies
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {results.wiki.length > 0 ? (
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#8e98b5]">
                    Wiki Guides
                  </h3>
                  <ul className="space-y-1">
                    {results.wiki.map((item) => (
                      <li key={item.id}>
                        <Link
                          href={`/wiki/${item.slug}`}
                          onClick={() => onOpenChange(false)}
                          className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-[#171a26]"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <BookOpen
                              className="h-4 w-4 shrink-0 text-[#34d399]"
                              aria-hidden="true"
                            />
                            <span className="truncate font-medium text-[#f1f3f9]">
                              {item.title}
                            </span>
                          </span>
                          <span className="shrink-0 text-xs text-[#8e98b5]">
                            {item.readingTimeMinutes} min read
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {results.members.length > 0 ? (
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#8e98b5]">
                    Members
                  </h3>
                  <ul className="space-y-1">
                    {results.members.map((member) => (
                      <li key={member.username}>
                        <Link
                          href={`/members/${member.username}`}
                          onClick={() => onOpenChange(false)}
                          className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-[#171a26]"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <User
                              className="h-4 w-4 shrink-0 text-[#adb6cf]"
                              aria-hidden="true"
                            />
                            <span className="truncate font-medium text-[#f1f3f9]">
                              {member.displayName} (@{member.username})
                            </span>
                          </span>
                          <span className="shrink-0 font-mono text-xs text-[#8e98b5]">
                            {member.minecraftIgn}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
