import type { Metadata } from "next";
import { showcasesMock } from "@/data/showcases";
import { PageHeader } from "@/components/layout/page-header";
import { ShowcaseGalleryClient } from "@/components/showcase/showcase-gallery-client";

export const metadata: Metadata = {
  title: "Build Showcase",
  description:
    "Explore survival builds, megabases, redstone rooms, and community projects on LunexSMP.",
};

export default function ShowcasePage() {
  return (
    <div>
      <PageHeader
        title="Build Showcase"
        description="Visual gallery of LunexSMP survival builds, decorated farms, and cooperative town landmarks."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Showcase" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <ShowcaseGalleryClient items={showcasesMock} />
      </div>
    </div>
  );
}
