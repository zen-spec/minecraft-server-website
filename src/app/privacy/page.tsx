import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy notice for the Lunex Community frontend prototype.",
};

export default function PrivacyPage() {
  return (
    <div>
      <PageHeader
        title="Privacy Policy"
        description="How Lunex Community handles member information (prototype notice)."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Privacy Policy" }]}
      />
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 text-sm leading-7 text-[#d9e0f2]">
        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#f1f3f9]">
            1. Frontend Prototype Status
          </h2>
          <p>
            This Lunex Community web portal is currently a frontend-only prototype. Forms
            for login, registration, thread creation, and schematic uploads validate
            inputs inside your browser and do not transmit or store personal data on a
            backend server.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#f1f3f9]">
            2. Future Backend Integration
          </h2>
          <p>
            When authentication and database services are connected, this page will be
            updated with exact data retention terms, account deletion steps, and server-side
            privacy controls for LunexSMP members.
          </p>
        </section>
      </div>
    </div>
  );
}
