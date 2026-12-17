import type {
  CategoryDefinition,
  ForumCategorySlug,
  SchematicCategorySlug,
  ShowcaseCategorySlug,
  WikiCategorySlug,
} from "@/types";

export const forumCategories: CategoryDefinition<ForumCategorySlug>[] = [
  {
    slug: "general-discussion",
    name: "General Discussion",
    description: "Server news, survival stories, and everyday LunexSMP conversation.",
    accentTone: "slate",
  },
  {
    slug: "questions-help",
    name: "Questions & Help",
    description: "Get assistance with claims, cross-play connection, commands, and mechanics.",
    accentTone: "blue",
  },
  {
    slug: "suggestions",
    name: "Suggestions",
    description: "Propose quality-of-life improvements, economy tweaks, and community events.",
    accentTone: "violet",
  },
  {
    slug: "bug-reports",
    name: "Bug Reports",
    description: "Report Bedrock parity quirks, world glitches, or plugin edge cases.",
    accentTone: "rose",
  },
  {
    slug: "redstone-farms",
    name: "Redstone & Farms",
    description: "Discuss mob farm rates, storage tech, chunk loading, and TPS-friendly designs.",
    accentTone: "amber",
  },
  {
    slug: "builds-showcase",
    name: "Builds & Showcase",
    description: "Share work-in-progress builds, palette tests, and town collaborations.",
    accentTone: "emerald",
  },
  {
    slug: "team-recruitment",
    name: "Team Recruitment",
    description: "Recruit builders, diggers, and shop partners for shared survival bases.",
    accentTone: "violet",
  },
];

export const schematicCategories: CategoryDefinition<SchematicCategorySlug>[] = [
  {
    slug: "survival-base",
    name: "Survival Base",
    description: "Complete starter houses, cliffside bunkers, and multi-floor survival hubs.",
    accentTone: "emerald",
  },
  {
    slug: "farms",
    name: "Farms",
    description: "Iron, gunpowder, raid, villager crop, and bamboo auto-harvest setups.",
    accentTone: "amber",
  },
  {
    slug: "redstone",
    name: "Redstone",
    description: "Piston doors, super smelters, potion brewers, and compact logic modules.",
    accentTone: "rose",
  },
  {
    slug: "storage-systems",
    name: "Storage Systems",
    description: "Multi-item sorters, shulker loaders, and bulk hall templates.",
    accentTone: "blue",
  },
  {
    slug: "shops",
    name: "Shops",
    description: "Compact market stalls and Nether-hub storefronts ready for economy plots.",
    accentTone: "violet",
  },
  {
    slug: "medieval-builds",
    name: "Medieval Builds",
    description: "Timber-frame taverns, stone towers, bridges, and harbor warehouses.",
    accentTone: "amber",
  },
  {
    slug: "modern-builds",
    name: "Modern Builds",
    description: "Clean concrete villas, glass observatories, and sleek trading halls.",
    accentTone: "blue",
  },
  {
    slug: "spawn-structures",
    name: "Spawn Structures",
    description: "Nether hub portals, public enchanting halls, and town center landmarks.",
    accentTone: "violet",
  },
  {
    slug: "other",
    name: "Other",
    description: "Statues, pixel art frames, terraforming stamps, and utility structures.",
    accentTone: "slate",
  },
];

export const showcaseCategories: CategoryDefinition<ShowcaseCategorySlug>[] = [
  {
    slug: "survival-builds",
    name: "Survival Builds",
    description: "Hand-built bases crafted entirely in LunexSMP survival.",
    accentTone: "emerald",
  },
  {
    slug: "redstone",
    name: "Redstone",
    description: "Complex mechanical doors, sorting vaults, and contraptions.",
    accentTone: "rose",
  },
  {
    slug: "farms",
    name: "Farms",
    description: "High-efficiency resource farms decorated to blend into the world.",
    accentTone: "amber",
  },
  {
    slug: "megabases",
    name: "Megabases",
    description: "Large-scale terraforming and multi-chunk architectural projects.",
    accentTone: "violet",
  },
  {
    slug: "decorations",
    name: "Decorations",
    description: "Interior detailing, street lamps, custom trees, and market props.",
    accentTone: "blue",
  },
  {
    slug: "community-projects",
    name: "Community Projects",
    description: "Shared towns, Nether highways, and public event arenas.",
    accentTone: "violet",
  },
];

export const wikiCategories: CategoryDefinition<WikiCategorySlug>[] = [
  {
    slug: "getting-started",
    name: "Getting Started",
    description: "First-join checklist, cross-play setup, and land claiming basics.",
    accentTone: "emerald",
  },
  {
    slug: "server-guide",
    name: "Server Guide",
    description: "Warps, Nether hub travel, Discord link guide, and player commands.",
    accentTone: "blue",
  },
  {
    slug: "economy",
    name: "Economy",
    description: "Player chest shops, auction board etiquette, and trade currency.",
    accentTone: "amber",
  },
  {
    slug: "survival-tips",
    name: "Survival Tips",
    description: "Mob caps, armor progression, and efficient Netherite mining.",
    accentTone: "slate",
  },
  {
    slug: "redstone",
    name: "Redstone",
    description: "Server-safe redstone practices and lag prevention tips.",
    accentTone: "rose",
  },
  {
    slug: "farms",
    name: "Farms",
    description: "Approved farm sizes, entity limits, and chunk loading behavior.",
    accentTone: "amber",
  },
  {
    slug: "rules",
    name: "Rules",
    description: "Community conduct, grief prevention, and allowed client mods.",
    accentTone: "violet",
  },
];

export const minecraftVersions = [
  "1.21.4",
  "1.21.1",
  "1.21",
  "1.20.4",
  "1.20.1",
] as const;

export const schematicFileTypes = [".litematic", ".schem", ".schematic"] as const;
