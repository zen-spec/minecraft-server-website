import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { SchematicDetailLiveClient } from "@/features/schematics/components/schematic-detail-live-client";
import { loadSchematicDetailData } from "@/features/schematics/queries/schematic-queries";
import { SchematicRepositoryError } from "@/server/dal/schematic-errors";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  try {
    const data = await loadSchematicDetailData(slug);
    if (!data) {
      return { title: "Schematic Not Found" };
    }
    return {
      title: data.schematic.title,
      description: data.schematic.excerpt,
    };
  } catch {
    return { title: "Schematic Blueprint" };
  }
}

export default async function SchematicDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let data: Awaited<ReturnType<typeof loadSchematicDetailData>> = null;
  let errorDescription: string | null = null;

  try {
    data = await loadSchematicDetailData(slug);
  } catch (err) {
    errorDescription =
      err instanceof SchematicRepositoryError
        ? err.message
        : "Unable to load this schematic right now.";
  }

  if (errorDescription) {
    return (
      <div>
        <PageHeader
          title="Schematic Blueprint"
          description="Inspect schematic details and download metadata."
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: "Schematics", href: "/schematics" },
            { label: "Detail" },
          ]}
        />
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          <ErrorState title="Schematic unavailable" description={errorDescription} />
        </div>
      </div>
    );
  }

  if (!data) {
    notFound();
  }

  return (
    <SchematicDetailLiveClient
      schematic={data.schematic}
      relatedSchematics={data.related}
      categories={data.categories}
      currentUserId={data.currentUser?.id ?? null}
      staffRole={data.staffRole}
    />
  );
}
