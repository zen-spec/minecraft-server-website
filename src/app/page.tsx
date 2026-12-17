import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Calendar, Flame, Megaphone, Upload } from "lucide-react";
import {
  communityStatsMock,
  latestAnnouncementsMock,
  serverStatusMock,
  upcomingActivitiesMock,
} from "@/data/server";
import { discussionsMock } from "@/data/discussions";
import { schematicsMock } from "@/data/schematics";
import { showcasesMock } from "@/data/showcases";
import { getMemberByUsername } from "@/data/members";
import { siteConfig } from "@/data/site-config";
import { ServerStatusCard } from "@/components/home/server-status-card";
import { CommunityStats } from "@/components/home/community-stats";
import { DiscussionCard } from "@/components/forum/discussion-card";
import { SchematicCard } from "@/components/schematics/schematic-card";
import { Badge } from "@/components/ui/badge";
import { DemoNoticeBanner } from "@/components/shared/demo-notice-banner";

export default function HomePage() {
  const recentDiscussions = discussionsMock.slice(0, 4);
  const trendingTopics = discussionsMock.filter((d) => d.isTrending).slice(0, 4);
  const featuredSchematics = schematicsMock.filter((s) => s.isFeatured).slice(0, 3);
  const featuredShowcases = showcasesMock.filter((s) => s.isFeatured).slice(0, 3);

  return (
    <div className="flex flex-col">
      {/* Hero Section: Editorial Composition + Minecraft Harbor Megabase */}
      <section
        aria-labelledby="hero-heading"
        className="border-b border-[#242a3d] bg-[#08090d]"
      >
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-4">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#59a6e8]">
                  {siteConfig.parentBrand} · Indonesian Survival Portal
                </p>
                <h1
                  id="hero-heading"
                  className="font-display text-4xl font-bold tracking-tight text-[#f1f3f9] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.06]"
                >
                  {siteConfig.tagline}
                </h1>
                <p className="max-w-[60ch] text-base leading-relaxed text-[#adb6cf] sm:text-lg">
                  A shared workspace for LunexSMP players across Java and Bedrock.
                  Publish survival schematics, troubleshoot redstone farms, showcase
                  district builds, and keep server guides organized.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/forum"
                  className="inline-flex min-h-12 items-center justify-center rounded-md bg-[#6552e8] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#7563f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a799ff]"
                >
                  Browse Community
                </Link>
                <Link
                  href="/schematics"
                  className="inline-flex min-h-12 items-center justify-center rounded-md border border-[#323a54] bg-[#141722] px-6 py-3 text-sm font-semibold text-[#f1f3f9] transition-colors hover:border-[#4e5980] hover:bg-[#1a1f2e]"
                >
                  Explore Schematics
                </Link>
              </div>

              <figure className="overflow-hidden rounded-lg border border-[#2a3148] bg-[#0e1017]">
                <Image
                  src="/images/hero-lunex-citadel.jpg"
                  alt="Twilight Minecraft harbor town with deepslate seawalls, copper-roofed timber dockhouses, and an obsidian citadel overlooking the bay"
                  width={1280}
                  height={720}
                  priority
                  fetchPriority="high"
                  className="aspect-[16/9] w-full object-cover"
                />
                <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-[#242a3d] bg-[#0b0d14] px-4 py-2.5 text-xs text-[#9ba6c2]">
                  <span>Featured world scene: Harbor South &amp; Obsidian Citadel</span>
                  <span className="font-mono text-[#59a6e8]">
                    X: -420  Y: 64  Z: 1180
                  </span>
                </figcaption>
              </figure>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <ServerStatusCard server={serverStatusMock} />

              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/wiki"
                  className="flex flex-col gap-1.5 rounded-lg border border-[#242a3d] bg-[#0e1017] p-4 transition-colors hover:border-[#3b4463] hover:bg-[#141722]"
                >
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#f1f3f9]">
                    <BookOpen className="h-4 w-4 text-[#59a6e8]" aria-hidden="true" />
                    <span>Server Wiki</span>
                  </span>
                  <span className="text-xs text-[#8e98b5]">
                    Claims, cross-play &amp; rules
                  </span>
                </Link>

                <Link
                  href="/schematics/upload"
                  className="flex flex-col gap-1.5 rounded-lg border border-[#242a3d] bg-[#0e1017] p-4 transition-colors hover:border-[#3b4463] hover:bg-[#141722]"
                >
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#f1f3f9]">
                    <Upload className="h-4 w-4 text-[#a799ff]" aria-hidden="true" />
                    <span>Share Blueprint</span>
                  </span>
                  <span className="text-xs text-[#8e98b5]">
                    .litematic, .schem, .schematic
                  </span>
                </Link>
              </div>

              <DemoNoticeBanner
                compact
                message={siteConfig.prototypeNotices.globalBanner}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Snapshot */}
      <CommunityStats stats={communityStatsMock} />

      {/* Recent Discussions + Trending Topics & Upcoming Activities */}
      <section
        aria-labelledby="discussions-heading"
        className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="discussions-heading"
                  className="font-display text-2xl font-bold tracking-tight text-[#f1f3f9] sm:text-3xl"
                >
                  Recent Forum Discussions
                </h2>
                <p className="mt-1 text-sm text-[#adb6cf]">
                  Active town planning, farm tuning, and cross-play support threads.
                </p>
              </div>
              <Link
                href="/forum"
                className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#59a6e8] hover:text-[#8cc6ff]"
              >
                <span>All discussions</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="space-y-4">
              {recentDiscussions.map((thread) => (
                <DiscussionCard key={thread.id} thread={thread} />
              ))}
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <div className="rounded-lg border border-[#242a3d] bg-[#0e1017] p-5">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-[#f5b841]" aria-hidden="true" />
                <h3 className="text-base font-semibold text-[#f1f3f9]">
                  Trending Topics
                </h3>
              </div>
              <ul className="mt-4 divide-y divide-[#22273a]">
                {trendingTopics.map((topic, index) => (
                  <li key={topic.id} className="py-3 first:pt-0 last:pb-0">
                    <Link
                      href={`/forum/${topic.slug}`}
                      className="group block space-y-1"
                    >
                      <span className="font-mono text-xs text-[#8e98b5]">
                        0{index + 1} · {topic.replyCount} replies
                      </span>
                      <p className="text-sm font-medium text-[#f1f3f9] group-hover:text-[#59a6e8] line-clamp-2">
                        {topic.title}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-[#242a3d] bg-[#0e1017] p-5">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#59a6e8]" aria-hidden="true" />
                <h3 className="text-base font-semibold text-[#f1f3f9]">
                  Upcoming Activities
                </h3>
              </div>
              <ul className="mt-4 space-y-3">
                {upcomingActivitiesMock.map((event) => {
                  const host = getMemberByUsername(event.hostUsername);
                  return (
                    <li
                      key={event.id}
                      className="rounded-md border border-[#22273a] bg-[#141722] p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone="blue">{event.category}</Badge>
                        <span className="font-mono text-xs text-[#fcd374]">
                          {event.schedule}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#f1f3f9]">
                        {event.title}
                      </p>
                      <p className="text-xs text-[#adb6cf]">
                        {event.location} · Host:{" "}
                        <Link
                          href={`/members/${host.username}`}
                          className="text-[#59a6e8] hover:underline"
                        >
                          {host.displayName}
                        </Link>
                      </p>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </div>
      </section>

      {/* Featured Schematics */}
      <section
        aria-labelledby="featured-schematics-heading"
        className="border-y border-[#242a3d] bg-[#0d0f16] py-12 lg:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="featured-schematics-heading"
                className="font-display text-2xl font-bold tracking-tight text-[#f1f3f9] sm:text-3xl"
              >
                Featured Schematics
              </h2>
              <p className="mt-1 text-sm text-[#adb6cf]">
                Community-shared .litematic and .schem templates built for survival towns.
              </p>
            </div>
            <Link
              href="/schematics"
              className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#59a6e8] hover:text-[#8cc6ff]"
            >
              <span>Open Schematic Library</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featuredSchematics.map((schematic) => (
              <SchematicCard key={schematic.id} schematic={schematic} />
            ))}
          </div>
        </div>
      </section>

      {/* Community Showcase */}
      <section
        aria-labelledby="showcase-heading"
        className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="showcase-heading"
              className="font-display text-2xl font-bold tracking-tight text-[#f1f3f9] sm:text-3xl"
            >
              Community Showcase
            </h2>
            <p className="mt-1 text-sm text-[#adb6cf]">
              Survival megabases, public infrastructure, and decorated farms from LunexSMP.
            </p>
          </div>
          <Link
            href="/showcase"
            className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#59a6e8] hover:text-[#8cc6ff]"
          >
            <span>Browse Gallery</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-12">
          {featuredShowcases.map((item, idx) => {
            const author = getMemberByUsername(item.authorUsername);
            const colSpan = idx === 0 ? "md:col-span-6" : "md:col-span-3";
            return (
              <article
                key={item.id}
                className={`${colSpan} group flex flex-col overflow-hidden rounded-lg border border-[#242a3d] bg-[#0e1017] transition-colors hover:border-[#3b4463]`}
              >
                <Link href="/showcase" className="block overflow-hidden bg-[#08090d]">
                  <Image
                    src={item.image}
                    alt={item.title}
                    width={960}
                    height={540}
                    className="aspect-[16/9] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </Link>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="text-base font-semibold text-[#f1f3f9]">
                      <Link href="/showcase" className="hover:text-[#59a6e8]">
                        {item.title}
                      </Link>
                    </h3>
                    <p className="mt-1 text-xs text-[#adb6cf] line-clamp-2">
                      {item.description}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-[#8e98b5]">
                    <span>by {author.displayName}</span>
                    <span className="font-mono">{item.likes} likes</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Latest Announcements */}
      <section
        aria-labelledby="announcements-heading"
        className="border-t border-[#242a3d] bg-[#0d0f16] py-12 lg:py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <Megaphone className="h-5 w-5 text-[#59a6e8]" aria-hidden="true" />
            <h2
              id="announcements-heading"
              className="font-display text-2xl font-bold tracking-tight text-[#f1f3f9]"
            >
              Latest Announcements
            </h2>
          </div>

          <div className="mt-6 divide-y divide-[#22273a] rounded-lg border border-[#242a3d] bg-[#0e1017]">
            {latestAnnouncementsMock.map((item) => (
              <article
                key={item.id}
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Badge tone="slate">{item.tag}</Badge>
                    <span className="text-xs text-[#8e98b5]">{item.date}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#f1f3f9]">
                    <Link href={item.href} className="hover:text-[#59a6e8]">
                      {item.title}
                    </Link>
                  </h3>
                  <p className="text-sm text-[#adb6cf]">{item.summary}</p>
                </div>

                <Link
                  href={item.href}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md border border-[#323a54] bg-[#141722] px-4 py-2 text-xs font-semibold text-[#f1f3f9] transition-colors hover:border-[#4e5980] hover:bg-[#1a1f2e]"
                >
                  <span>Read update</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
