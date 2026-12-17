import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Community terms of service for the Lunex Community portal.",
};

export default function TermsPage() {
  return (
    <div>
      <PageHeader
        title="Terms of Service"
        description="Guidelines for participating in the Lunex Community portal."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Terms of Service" }]}
      />
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 text-sm leading-7 text-[#d9e0f2]">
        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#f1f3f9]">
            1. Community Conduct &amp; Attribution
          </h2>
          <p>
            Members sharing schematics, build showcases, and wiki guides agree to credit
            original creators when adapting existing builds and to follow LunexSMP server
            fair-play guidelines.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#f1f3f9]">
            2. Schematic File Safety
          </h2>
          <p>
            Once file storage is connected in the backend phase, uploaded .litematic,
            .schem, and .schematic files will pass server-side validation and moderation
            before becoming publicly downloadable.
          </p>
        </section>
      </div>
    </div>
  );
}
