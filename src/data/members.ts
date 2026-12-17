import type { MemberProfile } from "@/types";

export const membersMock: MemberProfile[] = [
  {
    username: "nadia_builds",
    displayName: "Nadia",
    minecraftIgn: "NadiaKencana",
    edition: "Java",
    role: "Master Builder",
    joinDate: "March 2024",
    bio: "Architectural builder focused on deepslate harbors, weathered copper roofs, and survival-friendly Litematica templates for town districts.",
    reputation: 1840,
    avatarColor: "#6552e8",
    coverTone: "from-[#1a1836] via-[#131728] to-[#0f131f]",
    badges: [
      {
        id: "b-architect",
        label: "District Architect",
        description: "Designed 3 public town structures in Season 4.",
        tone: "violet",
      },
      {
        id: "b-verified-creator",
        label: "Schematic Contributor",
        description: "Published 5+ community schematics in the archive.",
        tone: "blue",
      },
    ],
    stats: {
      discussions: 19,
      schematics: 8,
      showcases: 11,
      helpfulAnswers: 42,
    },
    recentActivity: [
      {
        id: "act-n1",
        type: "schematic",
        title: "Published Obsidian Harbor Warehouse (.litematic)",
        href: "/schematics/obsidian-harbor-warehouse",
        timestamp: "2 hours ago",
      },
      {
        id: "act-n2",
        type: "discussion",
        title: "Replied to Season 4 Spawn District Plot Applications",
        href: "/forum/season-4-spawn-district-applications",
        timestamp: "Yesterday",
      },
      {
        id: "act-n3",
        type: "showcase",
        title: "Shared Crescent Cliffside Port build screenshots",
        href: "/showcase",
        timestamp: "4 days ago",
      },
    ],
  },
  {
    username: "raka_redstone",
    displayName: "Raka",
    minecraftIgn: "RakaLogic",
    edition: "Java",
    role: "Technical Lead",
    joinDate: "January 2024",
    bio: "Designs TPS-friendly iron farms, silent item sorters, and modular super smelters tested on Paper 1.21 servers.",
    reputation: 2150,
    avatarColor: "#3b82f6",
    coverTone: "from-[#121d36] via-[#121626] to-[#0e111b]",
    badges: [
      {
        id: "b-tech",
        label: "Redstone Mentor",
        description: "Authored server-safe farm documentation.",
        tone: "blue",
      },
      {
        id: "b-helper",
        label: "Top Helper",
        description: "40+ marked helpful solutions in Questions & Help.",
        tone: "emerald",
      },
    ],
    stats: {
      discussions: 27,
      schematics: 12,
      showcases: 5,
      helpfulAnswers: 68,
    },
    recentActivity: [
      {
        id: "act-r1",
        type: "schematic",
        title: "Published Compact 4-Module Iron Foundry (.schem)",
        href: "/schematics/compact-iron-foundry",
        timestamp: "5 hours ago",
      },
      {
        id: "act-r2",
        type: "wiki",
        title: "Updated Redstone Clock & Hopper Lag Prevention Guide",
        href: "/wiki/server-rules-and-technical-limits",
        timestamp: "2 days ago",
      },
    ],
  },
  {
    username: "dimas_smp",
    displayName: "Dimas",
    minecraftIgn: "DimasNusantara",
    edition: "Cross-play",
    role: "Community Guide",
    joinDate: "May 2024",
    bio: "Helps Bedrock and mobile PojavLauncher players get settled on LunexSMP, runs weekly town tours, and maintains the server wiki.",
    reputation: 1520,
    avatarColor: "#10b981",
    coverTone: "from-[#102622] via-[#111622] to-[#0d1018]",
    badges: [
      {
        id: "b-guide",
        label: "Wiki Maintainer",
        description: "Keeps starter and economy guides accurate.",
        tone: "emerald",
      },
    ],
    stats: {
      discussions: 34,
      schematics: 3,
      showcases: 6,
      helpfulAnswers: 55,
    },
    recentActivity: [
      {
        id: "act-d1",
        type: "discussion",
        title: "Posted Bedrock 1.21 Port & Shader Compatibility Notes",
        href: "/forum/bedrock-port-connection-and-resource-packs",
        timestamp: "6 hours ago",
      },
      {
        id: "act-d2",
        type: "wiki",
        title: "Updated First-Join Claim & Home Command Guide",
        href: "/wiki/first-join-survival-checklist",
        timestamp: "3 days ago",
      },
    ],
  },
  {
    username: "kirana_craft",
    displayName: "Kirana",
    minecraftIgn: "KiranaBloom",
    edition: "Bedrock",
    role: "Economy Trader",
    joinDate: "August 2024",
    bio: "Runs the Prismarine Exchange near Spawn East. Loves compact shop facades, villager trading halls, and organized storage rooms.",
    reputation: 1190,
    avatarColor: "#8b5cf6",
    coverTone: "from-[#211638] via-[#141626] to-[#0f111a]",
    badges: [
      {
        id: "b-merchant",
        label: "Market Architect",
        description: "Built 4 high-traffic player shop templates.",
        tone: "amber",
      },
    ],
    stats: {
      discussions: 14,
      schematics: 6,
      showcases: 9,
      helpfulAnswers: 23,
    },
    recentActivity: [
      {
        id: "act-k1",
        type: "schematic",
        title: "Published Amethyst Market Stall (.litematic)",
        href: "/schematics/amethyst-market-stall",
        timestamp: "1 day ago",
      },
    ],
  },
  {
    username: "bagas_terra",
    displayName: "Bagas",
    minecraftIgn: "BagasVoxel",
    edition: "Java",
    role: "Terraforming Specialist",
    joinDate: "February 2024",
    bio: "Builds custom basalt peaks, subterranean lush caves, and monumental Nether hubs with balanced block gradients.",
    reputation: 1380,
    avatarColor: "#0ea5e9",
    coverTone: "from-[#122436] via-[#121623] to-[#0c1018]",
    badges: [
      {
        id: "b-terra",
        label: "Landscape Crafter",
        description: "Featured in 3 Community Showcase collections.",
        tone: "blue",
      },
    ],
    stats: {
      discussions: 11,
      schematics: 5,
      showcases: 14,
      helpfulAnswers: 19,
    },
    recentActivity: [
      {
        id: "act-b1",
        type: "showcase",
        title: "Posted Basalt Spire Nether Hub centerpiece",
        href: "/showcase",
        timestamp: "2 days ago",
      },
    ],
  },
  {
    username: "tari_pixel",
    displayName: "Tari",
    minecraftIgn: "TariExplorer",
    edition: "Cross-play",
    role: "Member",
    joinDate: "October 2024",
    bio: "Survival explorer documenting ancient city expeditions, armor trim sets, and compact early-game bases.",
    reputation: 840,
    avatarColor: "#ec4899",
    coverTone: "from-[#28162c] via-[#151624] to-[#0f1018]",
    badges: [
      {
        id: "b-explorer",
        label: "Active Contributor",
        description: "Consistent forum and showcase contributor.",
        tone: "violet",
      },
    ],
    stats: {
      discussions: 16,
      schematics: 2,
      showcases: 7,
      helpfulAnswers: 14,
    },
    recentActivity: [
      {
        id: "act-t1",
        type: "discussion",
        title: "Started thread on Best Starter Food Farms for 1.21",
        href: "/forum/best-starter-food-farms-season-4",
        timestamp: "3 days ago",
      },
    ],
  },
];

export function getMemberByUsername(username: string): MemberProfile {
  return (
    membersMock.find((m) => m.username.toLowerCase() === username.toLowerCase()) ??
    membersMock[0]
  );
}
