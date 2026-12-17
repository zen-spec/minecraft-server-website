import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { SchematicModerationClient } from "@/features/schematics/components/schematic-moderation-client";
import { loadSchematicModerationData } from "@/features/schematics/queries/schematic-queries";
import { SchematicRepositoryError } from "@/server/dal/schematic-errors";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Schematic Moderation",
  description:
    "Staff review queue for schematic uploads, file revisions, reports, and moderation logs.",
};

export default async function SchematicModerationPage() {
  let data: Awaited<ReturnType<typeof loadSchematicModerationData>> | null =
    null;
  let errorDescription: string | null = null;

  try {
    data = await loadSchematicModerationData();
  } catch (err) {
    errorDescription =
      err instanceof SchematicRepositoryError
        ? err.message
        : "Unable to load schematic moderation portal right now.";
  }

  if (data && !data.authorized) {
    redirect("/schematics");
  }

  return (
    <div>
      <PageHeader
        title="Schematic Moderation"
        description="Approve pending blueprints, review version updates, handle reports, and inspect the audit trail."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Schematics", href: "/schematics" },
          { label: "Moderation" },
        ]}
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {data && data.authorized ? (
          <SchematicModerationClient
            staffRole={data.staffRole}
            schematics={data.schematics}
            pendingVersions={data.pendingVersions}
            reports={data.reports}
            logs={data.logs}
            categories={data.categories}
          />
        ) : (
          <ErrorState
            title="Schematic moderation unavailable"
            description={errorDescription ?? undefined}
          />
        )}
      </div>
    </div>
  );
}
