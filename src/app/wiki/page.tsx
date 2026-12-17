import type { Metadata } from "next";
import { wikiArticlesMock } from "@/data/wiki";
import { PageHeader } from "@/components/layout/page-header";
import { WikiExplorerClient } from "@/components/wiki/wiki-explorer-client";

export const metadata: Metadata = {
  title: "Server Wiki & Guides",
  description:
    "Searchable LunexSMP documentation covering starter commands, claims, chest shops, redstone limits, and server rules.",
};

export default function WikiPage() {
  return (
    <div>
      <PageHeader
        title="LunexSMP Wiki & Guides"
        description="Official survival guides, cross-play setup instructions, economy docs, and technical farm policies."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Wiki" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <WikiExplorerClient articles={wikiArticlesMock} />
      </div>
    </div>
  );
}
