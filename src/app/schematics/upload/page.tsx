import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { SchematicUploadClient } from "@/features/schematics/components/schematic-upload-client";
import { loadSchematicUploadData } from "@/features/schematics/queries/schematic-queries";
import { SchematicRepositoryError } from "@/server/dal/schematic-errors";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Upload Schematic",
  description:
    "Submit a Minecraft .litematic, .schem, or .schematic blueprint to Lunex Community.",
};

export default async function SchematicUploadPage() {
  let data: Awaited<ReturnType<typeof loadSchematicUploadData>> | null = null;
  let errorDescription: string | null = null;

  try {
    data = await loadSchematicUploadData();
  } catch (err) {
    errorDescription =
      err instanceof SchematicRepositoryError
        ? err.message
        : "Unable to load schematic upload form right now.";
  }

  if (data && !data.user) {
    redirect("/login");
  }

  return (
    <div>
      <PageHeader
        title="Upload Schematic"
        description="Share survival bases, farms, and redstone modules with the LunexSMP community."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Schematics", href: "/schematics" },
          { label: "Upload" },
        ]}
      />
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {data ? (
          <SchematicUploadClient categories={data.categories} />
        ) : (
          <ErrorState
            title="Upload workflow unavailable"
            description={errorDescription ?? undefined}
          />
        )}
      </div>
    </div>
  );
}
