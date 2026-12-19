import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Upload } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { SchematicLibraryLiveClient } from "@/features/schematics/components/schematic-library-live-client";
import { loadSchematicLibraryData } from "@/features/schematics/queries/schematic-queries";
import { schematicListQuerySchema } from "@/features/schematics/schemas/schematic-schemas";
import type { SchematicSortOption } from "@/features/schematics/types/schematic";
import { SchematicRepositoryError } from "@/server/dal/schematic-errors";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Schematic Library",
  description:
    "Browse Minecraft .litematic, .schem, and .schematic blueprints created by LunexSMP builders.",
};

interface SchematicsPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    version?: string;
    format?: string;
    sort?: string;
    page?: string;
  }>;
}

async function SchematicsContent({
  query,
}: {
  query: {
    search: string;
    categorySlug: string;
    version: string;
    fileFormat: "all" | ".schem" | ".schematic" | ".litematic";
    sort: SchematicSortOption;
    page: number;
  };
}) {
  try {
    const data = await loadSchematicLibraryData({
      search: query.search,
      categorySlug: query.categorySlug,
      version: query.version,
      fileFormat: query.fileFormat,
      sort: query.sort,
      page: query.page,
    });

    return (
      <SchematicLibraryLiveClient
        categories={data.categories}
        result={data.result}
        initialSearch={query.search}
        initialCategory={query.categorySlug}
        initialVersion={query.version}
        initialFileFormat={query.fileFormat}
        initialSort={query.sort}
        isStaff={data.isStaff}
      />
    );
  } catch (err) {
    const isSchemaMissing =
      err instanceof SchematicRepositoryError && err.code === "SCHEMA_MISSING";
    const description = isSchemaMissing
      ? "The schematics database migration has not been applied to this environment yet. Apply migration 20261216000004_schematics_system.sql to activate the live library."
      : err instanceof SchematicRepositoryError
        ? err.message
        : "Unable to load community schematics right now.";

    return (
      <ErrorState
        title={
          isSchemaMissing
            ? "Schematic library database setup pending"
            : "Unable to load schematics"
        }
        description={description}
      />
    );
  }
}

export default async function SchematicsPage({
  searchParams,
}: SchematicsPageProps) {
  const raw = await searchParams;
  const parsed = schematicListQuerySchema.safeParse({
    search: typeof raw.q === "string" ? raw.q : "",
    categorySlug: typeof raw.category === "string" ? raw.category : "all",
    version: typeof raw.version === "string" ? raw.version : "all",
    fileFormat: typeof raw.format === "string" ? raw.format : "all",
    sort: typeof raw.sort === "string" ? raw.sort : "latest",
    page: raw.page ?? 1,
  });

  const query = parsed.success
    ? parsed.data
    : {
        search: "",
        categorySlug: "all",
        version: "all",
        fileFormat: "all" as const,
        sort: "latest" as const,
        page: 1,
      };

  const suspenseKey = `${query.search}|${query.categorySlug}|${query.version}|${query.fileFormat}|${query.sort}|${query.page}`;

  return (
    <div>
      <PageHeader
        title="Schematic Library"
        description="Discover survival bases, TPS-friendly iron farms, automated storage halls, and Spawn shop templates."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Schematics" }]}
        actions={
          <Link
            href="/schematics/upload"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#6552e8] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7563f2]"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Upload Schematic</span>
          </Link>
        }
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <Suspense
          key={suspenseKey}
          fallback={
            <LoadingSkeleton
              variant="cards"
              count={6}
              label="Loading schematics..."
            />
          }
        >
          <SchematicsContent query={query} />
        </Suspense>
      </div>
    </div>
  );
}
