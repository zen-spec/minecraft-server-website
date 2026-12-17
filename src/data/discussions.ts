import type { DiscussionThread } from "@/types";

export const discussionsMock: DiscussionThread[] = [
  {
    id: "disc-1",
    slug: "season-4-spawn-district-applications",
    title: "Season 4 Spawn District Plot Applications & Build Guidelines",
    excerpt:
      "Plot reservations for the eastern harbor and northern market ring are open. Review plot dimensions, block palette guidelines, and coordinate claiming steps.",
    content: [
      "Welcome to the Season 4 Spawn District planning thread. Following the server reset vote, we divided the central archipelago into three architectural zones: Harbor East (maritime timber and stone), Market Ring (compact two-story shops), and Public Workshop (anvil halls, map room, and Nether portal plaza).",
      "Before requesting a plot, please prepare either a creative mode mockup screenshot or a .litematic preview so adjacent builders can coordinate roof heights and street sightlines. Standard shop plots are 17x17 blocks with a 24-block vertical limit from street level.",
      "Reply in this thread with your Minecraft IGN, preferred zone, and a short summary of what your shop or guild hall will offer to LunexSMP players.",
    ],
    category: "general-discussion",
    authorUsername: "nadia_builds",
    createdAt: "Dec 12, 2026",
    lastActivity: "18m ago",
    replyCount: 14,
    likeCount: 47,
    views: 318,
    isPinned: true,
    isTrending: true,
    tags: ["season-4", "spawn-district", "building"],
    replies: [
      {
        id: "rep-101",
        authorUsername: "kirana_craft",
        createdAt: "Dec 12, 2026",
        content:
          "Submitting Plot M-04 in the Market Ring for the Prismarine & Pottery Exchange. Height stays at 15 blocks so the clock tower behind remains visible.",
        likes: 12,
        isHelpfulAnswer: false,
      },
      {
        id: "rep-102",
        authorUsername: "dimas_smp",
        createdAt: "Dec 13, 2026",
        content:
          "Reminder for Bedrock builders: you can claim your assigned corner markers after a town coordinator sets the WorldGuard region.",
        likes: 9,
        isHelpfulAnswer: true,
      },
    ],
  },
  {
    id: "disc-2",
    slug: "bedrock-port-connection-and-resource-packs",
    title: "Bedrock 1.21 Connection Steps & Resource Pack Compatibility",
    excerpt:
      "Having trouble joining from Android, Windows Bedrock, or PojavLauncher? Here is the recommended port setup and tips for custom UI packs.",
    content: [
      "Several new Bedrock players asked why the default Java address alone did not resolve on mobile and console. Bedrock clients require the dedicated port 19132 alongside the server hostname.",
      "If you experience texture flicker on custom shop signs, disable third-party shader packs that override vanilla font atlases, then reconnect so the cross-play resource pack downloads cleanly.",
      "Share your device model and client version below if you still encounter timeout errors during peak evening WIB hours.",
    ],
    category: "questions-help",
    authorUsername: "dimas_smp",
    createdAt: "Dec 11, 2026",
    lastActivity: "1h ago",
    replyCount: 19,
    likeCount: 38,
    views: 412,
    isPinned: true,
    isTrending: true,
    tags: ["bedrock", "cross-play", "connection"],
    replies: [
      {
        id: "rep-201",
        authorUsername: "tari_pixel",
        createdAt: "Dec 11, 2026",
        content:
          "Adding the server via Friends tab relay on console worked after switching DNS to 1.1.1.1. Thanks for writing this up.",
        likes: 7,
        isHelpfulAnswer: true,
      },
    ],
  },
  {
    id: "disc-3",
    slug: "tps-friendly-iron-farm-layout-1-21",
    title: "TPS-Friendly Iron Farm Spacing for Shared Survival Towns",
    excerpt:
      "How far apart should villager pods sit so iron golem spawning stays reliable without piling up idle pathfinding entities?",
    content: [
      "When two or three players build iron farms inside the same town claim, villager POI caching and zombie line-of-sight checks can drop efficiency or spike tick times.",
      "In our tests on 1.21.4, keeping at least 32 blocks horizontally between independent pods and limiting each pod to 3 villagers with a solid block roof above the spawn platform keeps rates steady at ~380 ingots per hour per module.",
      "I attached the schematic reference in the Schematics library under Compact 4-Module Iron Foundry for anyone building near a community hub.",
    ],
    category: "redstone-farms",
    authorUsername: "raka_redstone",
    createdAt: "Dec 10, 2026",
    lastActivity: "3h ago",
    replyCount: 11,
    likeCount: 54,
    views: 289,
    isTrending: true,
    tags: ["iron-farm", "redstone", "tps"],
    replies: [
      {
        id: "rep-301",
        authorUsername: "bagas_terra",
        createdAt: "Dec 10, 2026",
        content:
          "Replacing open trapdoors around the beds with solid cobblestone slabs stopped the golems from spawning on the side wall in our harbor build.",
        likes: 15,
        isHelpfulAnswer: true,
      },
    ],
  },
  {
    id: "disc-4",
    slug: "nether-ice-highway-color-coding-proposal",
    title: "Proposal: Color-Coded Glass Banners for Nether Ice Highways",
    excerpt:
      "Let's standardize cardinal tunnel signs and ice boat lane widths before players branch deeper past 5,000 blocks in the Nether.",
    content: [
      "Right now North and West tunnels use two different ice widths, and several player portals branch off without directional signage.",
      "Proposal: North uses Blue Terracotta + Soul Lanterns, East uses Amber Terracotta, South uses Crimson Nylium trim, and West uses Emerald trim. All main trunks stay 3 blocks wide with packed ice center lanes and button-protected side walkways.",
      "Vote or suggest adjustments in the replies so our weekend dig crew can finalize the template.",
    ],
    category: "suggestions",
    authorUsername: "bagas_terra",
    createdAt: "Dec 09, 2026",
    lastActivity: "5h ago",
    replyCount: 8,
    likeCount: 31,
    views: 196,
    tags: ["nether-hub", "infrastructure", "proposal"],
    replies: [
      {
        id: "rep-401",
        authorUsername: "nadia_builds",
        createdAt: "Dec 09, 2026",
        content:
          "Strongly agree on 3-wide tunnels. Placing stone buttons on the outer curb stops ghast and zombified piglin spawns cleanly.",
        likes: 8,
      },
    ],
  },
  {
    id: "disc-5",
    slug: "weekend-end-expedition-logistics",
    title: "Weekend Outer-End Expedition: Shulker & Elytra Group Run",
    excerpt:
      "Organizing a Saturday night group run past 3,000 blocks in the End for newer players who still need their first Elytra and shulker shells.",
    content: [
      "We are meeting at the End Fortress portal at 20:00 WIB this Saturday. Experienced flyers will bridge and scout End Cities while ground teams clear shulker rooms and share loot evenly.",
      "Recommended gear: Feather Falling IV boots, two stacks of scaffolding or cobblestone, water bucket, carved pumpkin, and at least 16 ender pearls.",
    ],
    category: "team-recruitment",
    authorUsername: "tari_pixel",
    createdAt: "Dec 08, 2026",
    lastActivity: "9h ago",
    replyCount: 16,
    likeCount: 43,
    views: 274,
    isTrending: true,
    tags: ["end-raid", "event", "co-op"],
    replies: [
      {
        id: "rep-501",
        authorUsername: "dimas_smp",
        createdAt: "Dec 08, 2026",
        content:
          "I will bring an Ender Chest and spare slow-falling potions for anyone joining without elytra yet.",
        likes: 11,
      },
    ],
  },
  {
    id: "disc-6",
    slug: "copper-bulb-door-delay-on-bedrock-clients",
    title: "Bug Report: Copper Bulb Visual State Desync on High-Ping Bedrock",
    excerpt:
      "Observed a brief client-side lighting state mismatch on rapid copper bulb T-flip-flops when playing on 180ms mobile ping.",
    content: [
      "While testing a compact storage indicator panel using copper bulbs and comparators, the redstone output updates accurately on the server, but the lit texture on Bedrock mobile occasionally stays visually inverted until a block update occurs nearby.",
      "Steps to reproduce: place a copper bulb driven by a 2-tick observer pulse and toggle rapidly from a Bedrock 1.21.4 client.",
    ],
    category: "bug-reports",
    authorUsername: "raka_redstone",
    createdAt: "Dec 07, 2026",
    lastActivity: "1d ago",
    replyCount: 5,
    likeCount: 17,
    views: 142,
    tags: ["bug", "bedrock", "copper-bulb"],
    replies: [],
  },
  {
    id: "disc-7",
    slug: "crescent-cliffside-port-progress-log",
    title: "Crescent Cliffside Port Build Log: Retaining Walls & Crane Rigging",
    excerpt:
      "Sharing palette experiments combining tuff bricks, stripped spruce, and oxidized copper for our coastal warehouse row.",
    content: [
      "After flattening the southern shoreline, we moved from terracotta tests to a darker base of cobbled deepslate and tuff bricks so the lanterns pop at night.",
      "Looking for feedback on the cargo crane silhouette before we save the final Litematica file for the community schematic archive.",
    ],
    category: "builds-showcase",
    authorUsername: "nadia_builds",
    createdAt: "Dec 06, 2026",
    lastActivity: "1d ago",
    replyCount: 9,
    likeCount: 52,
    views: 251,
    tags: ["medieval", "palette", "harbor"],
    replies: [],
  },
  {
    id: "disc-8",
    slug: "best-starter-food-farms-season-4",
    title: "Best Starter Food Farms for Early Survival Economy?",
    excerpt:
      "Comparing hoglin roast farms, automated kelp smokers, and villager carrot plots for fast early-game food supply.",
    content: [
      "For solo players starting away from Spawn, what food setup gives the best saturation per minute without needing dozens of iron hoppers on day one?",
      "Right now a 9x9 manual fortune potato plot plus a small chicken cooker feels quickest, though cooked porkchop scales way better once you reach the Nether roof.",
    ],
    category: "questions-help",
    authorUsername: "tari_pixel",
    createdAt: "Dec 05, 2026",
    lastActivity: "2d ago",
    replyCount: 13,
    likeCount: 29,
    views: 230,
    tags: ["food", "starter", "survival"],
    replies: [],
  },
  {
    id: "disc-9",
    slug: "multi-item-categorizer-vs-standard-filter",
    title: "When to Upgrade from ImpulseSV Filters to Multi-Item Sorters?",
    excerpt:
      "Breaking down hopper counts, lag footprint, and chest access speed for mid-size survival bases.",
    content: [
      "Once your base crosses 80 item types, single-item filter slices require massive halls and hundreds of locked hoppers.",
      "A hybrid layout works best on LunexSMP: keep standard ImpulseSV slices for your top 24 bulk blocks (cobble, deepslate, iron, bone, wood) and route everything else into a 16-slice multi-item categorizer.",
    ],
    category: "redstone-farms",
    authorUsername: "raka_redstone",
    createdAt: "Dec 04, 2026",
    lastActivity: "3d ago",
    replyCount: 7,
    likeCount: 41,
    views: 215,
    tags: ["storage", "sorter", "redstone"],
    replies: [],
  },
  {
    id: "disc-10",
    slug: "recruiting-builders-for-prismarine-guild",
    title: "Recruiting 3 Builders & 1 Terraformer for East Archipelago Town",
    excerpt:
      "We have a 250x250 claimed island ready with shared villager hall and iron supply. Looking for chill evening players.",
    content: [
      "Our East Archipelago town focuses on coastal bridges, terraced crop fields, and a shared map room. Voice chat on Discord is optional; clear signs and build spirit are what matter.",
      "Drop your IGN, timezone, and favorite build style below if you want a tour.",
    ],
    category: "team-recruitment",
    authorUsername: "kirana_craft",
    createdAt: "Dec 03, 2026",
    lastActivity: "4d ago",
    replyCount: 6,
    likeCount: 22,
    views: 178,
    tags: ["recruitment", "town", "builders"],
    replies: [],
  },
];

export function getDiscussionBySlug(slug: string): DiscussionThread | undefined {
  return discussionsMock.find((d) => d.slug === slug);
}
