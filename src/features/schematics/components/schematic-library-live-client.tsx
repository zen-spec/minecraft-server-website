"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Search,
  ShieldAlert,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { SchematicCardLive } from "@/features/schematics/components/schematic-card-live";
import {
  SCHEMATIC_ALLOWED_EXTENSIONS,
  SCHEMATIC_MINECRAFT_VERSIONS,
} from "@/features/schematics/schemas/schematic-schemas";
import type {
  PaginatedSchematicsResult,
  SchematicCategoryItem,
  SchematicSortOption,
} from "@/features/schematics/types/schematic";

interface SchematicLibraryLiveClientProps {
  categories: SchematicCategoryItem[];
  result: PaginatedSchematicsResult;
  initialSearch: string;
  initialCategory: string;
  initialVersion: string;
  initialFileFormat: string;
  initialSort: SchematicSortOption;
  isStaff: boolean;
}

export function SchematicLibraryLiveClient({
  categories,
  result,
  initialSearch,
  initialCategory,
  initialVersion,
  initialFileFormat,
  initialSort,
  isStaff,
}: SchematicLibraryLiveClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchValue, setSearchValue] = useState(initialSearch);
  const [layout, setLayout] = useState<"grid" | "list">("grid");

  function pushQuery(next: {
    search?: string;
    category?: string;
    version?: string;
    format?: string;
    sort?: SchematicSortOption;
    page?: number;
  }) {
    const q = (next.search ?? searchValue).trim();
    const cat = next.category ?? initialCategory;
    const ver = next.version ?? initialVersion;
    const fmt = next.format ?? initialFileFormat;
    const sort = next.sort ?? initialSort;
    const page = next.page ?? 1;

    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (cat && cat !== "all") params.set("category", cat);
    if (ver && ver !== "all") params.set("version", ver);
    if (fmt && fmt !== "all") params.set("format", fmt);
    if (sort && sort !== "latest") params.set("sort", sort);
    if (page > 1) params.set("page", String(page));

    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `/schematics?${qs}` : "/schematics");
    });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    pushQuery({ search: searchValue, page: 1 });
  }

  function resetAll() {
    setSearchValue("");
    startTransition(() => {
      router.push("/schematics");
    });
  }

  const isFiltered =
    Boolean(initialSearch) ||
    initialCategory !== "all" ||
    initialVersion !== "all" ||
    initialFileFormat !== "all";

  return (
    <div className="space-y-10">
      {!isFiltered && result.featured.length > 0 ? (
        <section aria-labelledby="featured-library-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="featured-library-heading"
              className="font-display text-xl font-bold text-[#f1f3f9]"
            >
              Featured Building Blueprints
            </h2>
            <span className="text-xs text-[#8e98b5]">
              Staff-curated community schematics
            </span>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {result.featured.map((item, idx) => (
              <SchematicCardLive
                key={item.id}
                schematic={item}
                priorityImage={idx === 0}
              />
            ))}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="all-schematics-heading" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="all-schematics-heading"
            className="font-display text-xl font-bold text-[#f1f3f9]"
          >
            Archive Directory ({result.totalCount})
          </h2>

          {isStaff ? (
            <Link
              href="/schematics/moderation"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#6552e8]/50 bg-[#17142b] px-3.5 py-2 text-xs font-semibold text-[#c5baff] hover:bg-[#211d3f]"
            >
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <span>Schematic Moderation Queue</span>
            </Link>
          ) : null}
        </div>

        {/* Filter & Search Bar */}
        <div className="rounded-lg border border-[#242a3d] bg-[#0e1017] p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <form
              onSubmit={handleSearchSubmit}
              className="relative md:col-span-5"
            >
              <label htmlFor="schematic-search" className="sr-only">
                Search schematics
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e98b5]"
                aria-hidden="true"
              />
              <Input
                id="schematic-search"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search builds, farms, redstone, MC version..."
                className="pl-10 pr-20 bg-[#141722] border-[#323a54]"
              />
              <button
                type="submit"
                disabled={isPending}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md border border-[#323a54] bg-[#1b2030] px-2.5 py-1 text-xs font-medium text-[#d9e0f2] hover:bg-[#242b40]"
              >
                Search
              </button>
            </form>

            <div className="md:col-span-2">
              <Select
                value={initialVersion}
                onValueChange={(val) => pushQuery({ version: val, page: 1 })}
              >
                <SelectTrigger aria-label="Filter by Minecraft version">
                  <SelectValue placeholder="All Versions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Versions</SelectItem>
                  {SCHEMATIC_MINECRAFT_VERSIONS.map((ver) => (
                    <SelectItem key={ver} value={ver}>
                      MC {ver}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select
                value={initialFileFormat}
                onValueChange={(val) => pushQuery({ format: val, page: 1 })}
              >
                <SelectTrigger aria-label="Filter by file type">
                  <SelectValue placeholder="All Formats" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Formats</SelectItem>
                  {SCHEMATIC_ALLOWED_EXTENSIONS.map((ft) => (
                    <SelectItem key={ft} value={ft}>
                      {ft}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select
                value={initialSort}
                onValueChange={(val) =>
                  pushQuery({ sort: val as SchematicSortOption, page: 1 })
                }
              >
                <SelectTrigger aria-label="Sort schematics">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="latest">Latest Approved</SelectItem>
                  <SelectItem value="most-downloaded">Most Downloaded</SelectItem>
                  <SelectItem value="most-favorited">Most Favorited</SelectItem>
                  <SelectItem value="featured">Featured First</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div
              className="flex items-center justify-end gap-1 md:col-span-1"
              role="group"
              aria-label="Schematic layout view"
            >
              <button
                type="button"
                onClick={() => setLayout("grid")}
                aria-label="Grid view"
                aria-pressed={layout === "grid"}
                className={`inline-flex h-11 w-11 items-center justify-center rounded-lg border transition-colors ${
                  layout === "grid"
                    ? "border-[#6552e8] bg-[#6552e8]/20 text-[#c5baff]"
                    : "border-[#2a314a] bg-[#141722] text-[#8e98b5] hover:text-[#f1f3f9]"
                }`}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setLayout("list")}
                aria-label="List view"
                aria-pressed={layout === "list"}
                className={`inline-flex h-11 w-11 items-center justify-center rounded-lg border transition-colors ${
                  layout === "list"
                    ? "border-[#6552e8] bg-[#6552e8]/20 text-[#c5baff]"
                    : "border-[#2a314a] bg-[#141722] text-[#8e98b5] hover:text-[#f1f3f9]"
                }`}
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            className="flex flex-wrap gap-2 border-t border-[#202638] pt-3"
            role="tablist"
            aria-label="Schematic categories"
          >
            <button
              type="button"
              role="tab"
              aria-selected={initialCategory === "all"}
              onClick={() => pushQuery({ category: "all", page: 1 })}
              className={`min-h-9 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                initialCategory === "all"
                  ? "border-[#6552e8] bg-[#6552e8] text-white"
                  : "border-[#2a314a] bg-[#141722] text-[#adb6cf] hover:border-[#3d4769] hover:text-[#f1f3f9]"
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => {
              const active = initialCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => pushQuery({ category: cat.slug, page: 1 })}
                  className={`min-h-9 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-[#6552e8] bg-[#6552e8] text-white"
                      : "border-[#2a314a] bg-[#141722] text-[#adb6cf] hover:border-[#3d4769] hover:text-[#f1f3f9]"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Results */}
        {result.items.length === 0 ? (
          <EmptyState
            title="No approved schematics match these filters"
            description={
              isFiltered
                ? "Try clearing your search terms, Minecraft version, or category filter."
                : "Approved community schematics will appear here once reviewed by staff."
            }
            actionLabel={isFiltered ? "Reset All Filters" : "Upload First Schematic"}
            onAction={isFiltered ? resetAll : undefined}
            actionHref={isFiltered ? undefined : "/schematics/upload"}
          />
        ) : layout === "list" ? (
          <div className="space-y-4">
            {result.items.map((item) => (
              <SchematicCardLive key={item.id} schematic={item} layout="list" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {result.items.map((item) => (
              <SchematicCardLive key={item.id} schematic={item} layout="grid" />
            ))}
          </div>
        )}

        {/* Pagination */}
        {result.totalPages > 1 ? (
          <nav
            aria-label="Schematic library pagination"
            className="flex items-center justify-between border-t border-[#242a3f] pt-5"
          >
            <p className="text-xs text-[#8e98b5]">
              Page {result.page} of {result.totalPages} ({result.totalCount} total)
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={result.page <= 1 || isPending}
                onClick={() => pushQuery({ page: result.page - 1 })}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={result.page >= result.totalPages || isPending}
                onClick={() => pushQuery({ page: result.page + 1 })}
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </nav>
        ) : null}
      </section>
    </div>
  );
}
