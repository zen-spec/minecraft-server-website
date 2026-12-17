import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, ListTree } from "lucide-react";
import { getWikiBySlug, wikiArticlesMock } from "@/data/wiki";
import { wikiCategories } from "@/data/categories";
import { getMemberByUsername } from "@/data/members";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/shared/user-avatar";

export async function generateStaticParams() {
  return wikiArticlesMock.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getWikiBySlug(slug);
  if (!article) return { title: "Guide Not Found" };
  return {
    title: article.title,
    description: article.summary,
  };
}

export default async function WikiDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getWikiBySlug(slug);

  if (!article) {
    notFound();
  }

  const category = wikiCategories.find((c) => c.slug === article.category);
  const author = getMemberByUsername(article.authorUsername);
  const otherGuides = wikiArticlesMock
    .filter((a) => a.id !== article.id)
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Wiki", href: "/wiki" },
          { label: article.title },
        ]}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <article className="lg:col-span-8 rounded-xl border border-[#242a3f] bg-[#11131c] p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone={category?.accentTone ?? "violet"}>
              {category?.name ?? article.category}
            </Badge>
            <span className="inline-flex items-center gap-1 text-xs text-[#8e98b5]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{article.readingTimeMinutes} min read</span>
            </span>
            <span className="text-xs text-[#8e98b5]">
              Updated {article.updatedAt}
            </span>
          </div>

          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#f1f3f9]">
            {article.title}
          </h1>
          <p className="mt-3 text-base text-[#adb6cf] max-w-[70ch]">
            {article.summary}
          </p>

          <div className="mt-5 flex items-center gap-3 border-y border-[#242a3f] py-3.5">
            <UserAvatar
              username={author.username}
              displayName={author.displayName}
              color={author.avatarColor}
              size="sm"
            />
            <span className="text-xs text-[#adb6cf]">
              Guide maintained by{" "}
              <Link
                href={`/members/${author.username}`}
                className="font-semibold text-[#f1f3f9] hover:text-[#a594ff]"
              >
                {author.displayName}
              </Link>
            </span>
          </div>

          <div className="mt-7 space-y-8 max-w-[70ch]">
            {article.sections.map((section) => (
              <section key={section.id} id={section.id} className="scroll-mt-24 space-y-3">
                <h2 className="font-display text-xl font-bold text-[#f1f3f9]">
                  {section.heading}
                </h2>
                {section.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-base leading-7 text-[#d9e0f2]">
                    {p}
                  </p>
                ))}
                {section.bullets ? (
                  <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#adb6cf]">
                    {section.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                ) : null}
                {section.tip ? (
                  <div className="rounded-lg border border-[#2f5d8f] bg-[#132236] p-4 text-sm text-[#c7e2ff]">
                    <strong className="font-semibold text-white">Tip:</strong>{" "}
                    {section.tip}
                  </div>
                ) : null}
              </section>
            ))}
          </div>
        </article>

        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-5 lg:sticky lg:top-24 space-y-6">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#f1f3f9]">
                <ListTree className="h-4 w-4 text-[#a594ff]" aria-hidden="true" />
                <span>On This Page</span>
              </div>
              <nav aria-label="Article table of contents" className="mt-3">
                <ul className="space-y-2 text-sm">
                  {article.sections.map((section) => (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className="block rounded-md px-2 py-1 text-[#adb6cf] transition-colors hover:bg-[#171a26] hover:text-[#f1f3f9]"
                      >
                        {section.heading}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>

            <div className="border-t border-[#242a3f] pt-5">
              <h2 className="text-sm font-semibold text-[#f1f3f9]">
                More Guides
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm">
                {otherGuides.map((g) => (
                  <li key={g.id}>
                    <Link
                      href={`/wiki/${g.slug}`}
                      className="block text-[#adb6cf] hover:text-[#a594ff]"
                    >
                      {g.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
