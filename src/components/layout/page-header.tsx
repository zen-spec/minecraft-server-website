import type { ReactNode } from "react";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/layout/breadcrumbs";

interface PageHeaderProps {
  title: string;
  description: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
  meta?: ReactNode;
}

export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  meta,
}: PageHeaderProps) {
  return (
    <section className="border-b border-[#242a3f] bg-[#0e1018] py-8 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <Breadcrumbs items={breadcrumbs} />
        ) : null}
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-2">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#f1f3f9] sm:text-4xl">
              {title}
            </h1>
            <p className="text-base text-[#adb6cf]">{description}</p>
            {meta ? <div className="pt-1">{meta}</div> : null}
          </div>
          {actions ? (
            <div className="flex flex-wrap items-center gap-3 shrink-0">{actions}</div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
