import type {
  AnnouncementItem,
  CommunityActivityEvent,
  CommunityStatItem,
  ServerStatusData,
} from "@/types";
import { siteConfig } from "@/data/site-config";
import { discussionsMock } from "@/data/discussions";
import { schematicsMock } from "@/data/schematics";
import { showcasesMock } from "@/data/showcases";
import { wikiArticlesMock } from "@/data/wiki";

export const serverStatusMock: ServerStatusData = {
  isMockData: true,
  statusLabel: "Status Pending Backend",
  isOnline: false,
  serverName: siteConfig.server.name,
  region: siteConfig.server.region,
  primaryAddress: siteConfig.server.addressPlaceholder,
  onlinePlayers: null,
  maxPlayers: null,
  motd: "Survival Economy & Technical SMP | Java & Bedrock Cross-Play",
  lastSyncedNote:
    "Server address and live player query are centralized placeholders in src/data/site-config.ts.",
  editions: [
    {
      label: "Java Edition",
      address: siteConfig.server.addressPlaceholder,
      supportedVersions: siteConfig.server.supportedJavaVersions,
      notes: "Recommended for Litematica and WorldEdit schematic builders.",
    },
    {
      label: "Bedrock Edition",
      address: siteConfig.server.addressPlaceholder,
      port: siteConfig.server.bedrockPortPlaceholder,
      supportedVersions: siteConfig.server.supportedBedrockVersions,
      notes: "Configure port 19132 alongside the final server address for cross-play.",
    },
  ],
};

export const communityStatsMock: CommunityStatItem[] = [
  {
    id: "discussions",
    label: "Sample Discussions",
    value: discussionsMock.length,
    detail: "Active across 7 forum boards",
  },
  {
    id: "schematics",
    label: "Catalog Schematics",
    value: schematicsMock.length,
    detail: ".litematic, .schem & .schematic",
  },
  {
    id: "showcases",
    label: "Build Showcases",
    value: showcasesMock.length,
    detail: "Survival & redstone gallery",
  },
  {
    id: "wiki",
    label: "Wiki Guides",
    value: wikiArticlesMock.length,
    detail: "Server setup & survival docs",
  },
];

export const latestAnnouncementsMock: AnnouncementItem[] = [
  {
    id: "ann-1",
    title: "Season 4 Spawn District Plot Applications Open",
    summary:
      "Builders looking to open a player shop or guild hall near the main Nether hub can submit plot coordinates and schematic previews in the forum.",
    date: "Dec 12, 2026",
    tag: "Server Update",
    href: "/forum/season-4-spawn-district-applications",
  },
  {
    id: "ann-2",
    title: "Litematica Easy Place Policy & Redstone Lag Guidelines",
    summary:
      "Updated server guidelines clarify hopper clock limits, entity cramming thresholds, and safe placement settings for survival builders.",
    date: "Dec 09, 2026",
    tag: "Rules",
    href: "/wiki/server-rules-and-technical-limits",
  },
  {
    id: "ann-3",
    title: "Weekend End Busting & Shulker Box Supply Run",
    summary:
      "Community coordinators are organizing an outer-End expedition for newer survival players on Saturday evening WIB.",
    date: "Dec 06, 2026",
    tag: "Event",
    href: "/forum/weekend-end-expedition-logistics",
  },
];

export const upcomingActivitiesMock: CommunityActivityEvent[] = [
  {
    id: "act-1",
    title: "Technical Farm Audit & Lag Check Clinic",
    schedule: "Sat, 19:30 WIB",
    location: "Spawn West Workshop",
    category: "Redstone & Farms",
    hostUsername: "raka_redstone",
  },
  {
    id: "act-2",
    title: "Medieval Harbor District Build Session",
    schedule: "Sun, 15:00 WIB",
    location: "Warp: HarborSouth (-420, 68, 1180)",
    category: "Community Project",
    hostUsername: "nadia_builds",
  },
  {
    id: "act-3",
    title: "New Player Starter Kit & Town Tour",
    schedule: "Wed, 20:00 WIB",
    location: "Central Plaza Fountain",
    category: "Orientation",
    hostUsername: "dimas_smp",
  },
];
