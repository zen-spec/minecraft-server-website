import type { WikiArticle } from "@/types";

export const wikiArticlesMock: WikiArticle[] = [
  {
    id: "wiki-1",
    slug: "first-join-survival-checklist",
    title: "First-Join Survival Checklist & Cross-Play Setup",
    summary:
      "Everything new Java and Bedrock players need on day one: connecting reliably, setting homes, claiming land, and locating starter resources.",
    category: "getting-started",
    authorUsername: "dimas_smp",
    updatedAt: "Dec 12, 2026",
    readingTimeMinutes: 5,
    isFeatured: true,
    sections: [
      {
        id: "connecting-java-bedrock",
        heading: "Connecting from Java & Bedrock",
        paragraphs: [
          "LunexSMP supports Java Edition (1.20.4 to 1.21.4) and Bedrock Edition (1.21.x) in the same survival world. Use the address listed on the portal homepage, and enter port 19132 if you are joining from Bedrock.",
          "Once you arrive at Spawn Plaza, walk through the orientation archway or check the central notice board for regional warp coordinates.",
        ],
        bullets: [
          "Java players: direct connect or save server address with resource packs enabled.",
          "Bedrock mobile & Windows: enter server address + port 19132.",
          "Run /rtp or travel outward by boat before placing your first permanent claim.",
        ],
      },
      {
        id: "claiming-your-first-land",
        heading: "Claiming Your First Land Plot",
        paragraphs: [
          "Use a golden shovel or the claim menu command to mark two opposite corners of your base. Claims protect chests, villagers, and redstone blocks from griefing while allowing you to trust teammates explicitly.",
        ],
        tip: "Leave at least a 24-block buffer from neighboring claims so future road or harbor expansions stay tidy.",
      },
      {
        id: "essential-starter-commands",
        heading: "Essential Starter Commands",
        paragraphs: [
          "Set your primary bed and run /sethome base early. Keep /spawn handy for quick access to the player market ring and public enchanting workshop.",
        ],
      },
    ],
  },
  {
    id: "wiki-2",
    slug: "server-rules-and-technical-limits",
    title: "Server Rules, Fair Play & Technical Farm Limits",
    summary:
      "Community conduct standards, allowed utility mods like Litematica, and redstone/entity limits that keep TPS smooth for everyone.",
    category: "rules",
    authorUsername: "raka_redstone",
    updatedAt: "Dec 10, 2026",
    readingTimeMinutes: 6,
    isFeatured: true,
    sections: [
      {
        id: "community-conduct",
        heading: "Community Conduct & Grief Policy",
        paragraphs: [
          "Respect claimed builds, public farms, and shared Nether highways. Griefing, stealing from unclaimed town chests, or trapping portals is prohibited across all dimensions.",
        ],
      },
      {
        id: "allowed-client-mods",
        heading: "Allowed Client Mods & Litematica",
        paragraphs: [
          "Visual and building helper mods such as Iris, Sodium, MiniHUD, and Litematica schematic overlays are welcome. Automated baritone bots, x-ray texture packs, and rapid packet-spam printer modes are not permitted.",
        ],
        bullets: [
          "Allowed: Litematica blueprint overlay & single-click Easy Place within normal reach.",
          "Disallowed: Auto-miner bots, killaura/reach combat hacks, and multi-block instant printers.",
        ],
      },
      {
        id: "redstone-entity-caps",
        heading: "Redstone & Entity Caps",
        paragraphs: [
          "Keep continuous hopper clocks switched off when leaving your base, and cap single-pen livestock or villager clusters so nearby players do not suffer frame drops.",
        ],
        tip: "Use a lever or daylight detector shutoff on mob farms and bamboo crafters.",
      },
    ],
  },
  {
    id: "wiki-3",
    slug: "player-economy-and-chest-shops",
    title: "Player Economy, Chest Shops & Spawn Market Plots",
    summary:
      "How the diamond-backed player economy works, pricing guidelines, and setting up reliable chest shops in the Spawn Market Ring.",
    category: "economy",
    authorUsername: "kirana_craft",
    updatedAt: "Dec 09, 2026",
    readingTimeMinutes: 4,
    isFeatured: true,
    sections: [
      {
        id: "how-shops-work",
        heading: "Setting Up a Chest Shop",
        paragraphs: [
          "Place a barrel or single chest, crouch-click with the item you wish to sell, and enter the unit price in chat. Keep stock topped up or toggle an empty-stock sign notice so visitors know when a restock is scheduled.",
        ],
      },
      {
        id: "market-plot-etiquette",
        heading: "Spawn Market Plot Etiquette",
        paragraphs: [
          "Market plots are 17x17 blocks. Keep storefronts open to pedestrian walkways and display clear item frames or signs outside.",
        ],
      },
    ],
  },
  {
    id: "wiki-4",
    slug: "nether-hub-and-warp-directory",
    title: "Nether Hub Travel & Public Warp Directory",
    summary:
      "Navigate the Nether roof and cardinal ice highways safely without losing coordinates or colliding with branch portals.",
    category: "server-guide",
    authorUsername: "bagas_terra",
    updatedAt: "Dec 07, 2026",
    readingTimeMinutes: 4,
    sections: [
      {
        id: "cardinal-highways",
        heading: "Cardinal Ice Highways",
        paragraphs: [
          "Main Nether tunnels sit at Y=115 along X=0 and Z=0. Always dock your boat in the side bay when stepping away so other travelers have a clear lane.",
        ],
      },
      {
        id: "linking-your-portal",
        heading: "Linking Your Overworld Portal",
        paragraphs: [
          "Divide your Overworld X and Z coordinates by 8 before lighting a matching portal in the Nether, and post a directional sign at the nearest junction.",
        ],
      },
    ],
  },
  {
    id: "wiki-5",
    slug: "tps-friendly-redstone-practices",
    title: "TPS-Friendly Redstone & Hopper Optimization",
    summary:
      "Simple techniques to cut hopper checks, eliminate unnecessary dust updates, and keep large storage vaults lag-free.",
    category: "redstone",
    authorUsername: "raka_redstone",
    updatedAt: "Dec 05, 2026",
    readingTimeMinutes: 7,
    sections: [
      {
        id: "cover-unused-hoppers",
        heading: "Cap Open Hoppers with Composters",
        paragraphs: [
          "An uncovered hopper scans the air block above it every game tick for dropped items. Placing a composter, barrel, or furnace on top cuts that check dramatically.",
        ],
      },
      {
        id: "water-streams-over-hopper-lines",
        heading: "Prefer Ice Water Streams for Long Distances",
        paragraphs: [
          "Instead of chaining 30 hoppers across a room, use a single dropper elevator into packed-ice water streams with aligned chests.",
        ],
      },
    ],
  },
  {
    id: "wiki-6",
    slug: "approved-survival-farm-designs",
    title: "Approved Survival Farm Designs & Mob Cap Behavior",
    summary:
      "Understand how per-player mob caps and simulation distances affect iron, creeper, and raid farms on LunexSMP.",
    category: "farms",
    authorUsername: "raka_redstone",
    updatedAt: "Dec 03, 2026",
    readingTimeMinutes: 5,
    sections: [
      {
        id: "simulation-distance",
        heading: "Simulation Distance & AFK Spots",
        paragraphs: [
          "Stand within 44 blocks of kill chambers and light caves within 128 blocks around hostile mob farms for steady spawn rates without needing huge multi-layer towers.",
        ],
      },
    ],
  },
  {
    id: "wiki-7",
    slug: "netherite-and-trial-chamber-tips",
    title: "1.21 Trial Chambers & Safe Netherite Mining Tips",
    summary:
      "Practical gear preparation for Trial Spawners, Breeze encounters, and bed/TNT mining in the Nether wastes.",
    category: "survival-tips",
    authorUsername: "tari_pixel",
    updatedAt: "Dec 01, 2026",
    readingTimeMinutes: 5,
    sections: [
      {
        id: "trial-chamber-prep",
        heading: "Preparing for Trial Chambers",
        paragraphs: [
          "Bring milk buckets or honey bottles for Ominous Trials, plus a shield and Bow/Wind Charge mobility for Breeze rooms.",
        ],
      },
    ],
  },
];

export function getWikiBySlug(slug: string): WikiArticle | undefined {
  return wikiArticlesMock.find((a) => a.slug === slug);
}
