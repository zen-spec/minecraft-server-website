import type {
  LeaderboardCategoryId,
  LeaderboardContributionBreakdown,
  LeaderboardEntry,
  LeaderboardTimeframe,
} from "@/types";

export interface LeaderboardCategoryMeta {
  id: LeaderboardCategoryId;
  label: string;
  description: string;
  formulaNote: string;
  scoreLabel: string;
}

export interface LeaderboardTimeframeMeta {
  id: LeaderboardTimeframe;
  label: string;
}

export const leaderboardTimeframes: LeaderboardTimeframeMeta[] = [
  { id: "all-time", label: "All Time" },
  { id: "this-month", label: "This Month" },
  { id: "this-week", label: "This Week" },
];

export const leaderboardCategories: LeaderboardCategoryMeta[] = [
  {
    id: "most-active",
    label: "Most Active Members",
    description:
      "Overall sample participation combining forum threads, helpful answers, schematics, and showcase engagement.",
    formulaNote:
      "Sample score: (Discussions x 20) + (Helpful Answers x 15) + (Schematics x 45) + (Showcase Likes x 2)",
    scoreLabel: "Activity Pts",
  },
  {
    id: "top-contributors",
    label: "Top Contributors",
    description:
      "Community reputation derived from published schematics, helpful answers, discussions, and showcased builds.",
    formulaNote:
      "Sample score: (Schematics x 60) + (Helpful Answers x 20) + (Discussions x 15) + (Showcase Likes x 3)",
    scoreLabel: "Reputation",
  },
  {
    id: "most-helpful",
    label: "Most Helpful Members",
    description:
      "Players recognized for answering questions in Questions & Help and maintaining server documentation.",
    formulaNote: "Ranked directly by marked helpful answers in sample threads.",
    scoreLabel: "Helpful Answers",
  },
  {
    id: "schematic-creators",
    label: "Schematic Creators",
    description:
      "Builders ranked by simulated download volume across their shared .litematic and .schem files.",
    formulaNote: "Ranked by sample archive downloads across published schematics.",
    scoreLabel: "Downloads",
  },
  {
    id: "popular-showcases",
    label: "Most Popular Showcases",
    description:
      "Builders ranked by community appreciation on survival megabases, farms, and town projects.",
    formulaNote: "Ranked by total sample likes on build showcase entries.",
    scoreLabel: "Showcase Likes",
  },
];

interface MemberLeaderboardSeed {
  username: string;
  minecraftIgn: string;
  badges: Record<LeaderboardCategoryId, string>;
  metrics: Record<LeaderboardTimeframe, LeaderboardContributionBreakdown>;
}

const memberSeeds: MemberLeaderboardSeed[] = [
  {
    username: "raka_redstone",
    minecraftIgn: "RakaLogic",
    badges: {
      "most-active": "Technical Lead",
      "top-contributors": "Technical Lead",
      "most-helpful": "Redstone Mentor",
      "schematic-creators": "Farm Architect",
      "popular-showcases": "Redstone Rooms",
    },
    metrics: {
      "all-time": {
        discussions: 27,
        helpfulAnswers: 68,
        schematicsUploaded: 12,
        schematicDownloads: 6195,
        showcaseLikes: 250,
      },
      "this-month": {
        discussions: 7,
        helpfulAnswers: 16,
        schematicsUploaded: 3,
        schematicDownloads: 1420,
        showcaseLikes: 64,
      },
      "this-week": {
        discussions: 2,
        helpfulAnswers: 4,
        schematicsUploaded: 1,
        schematicDownloads: 390,
        showcaseLikes: 18,
      },
    },
  },
  {
    username: "nadia_builds",
    minecraftIgn: "NadiaKencana",
    badges: {
      "most-active": "Master Builder",
      "top-contributors": "District Architect",
      "most-helpful": "Build Reviewer",
      "schematic-creators": "Harbor Architect",
      "popular-showcases": "Harbor & Town Builds",
    },
    metrics: {
      "all-time": {
        discussions: 19,
        helpfulAnswers: 42,
        schematicsUploaded: 8,
        schematicDownloads: 2940,
        showcaseLikes: 298,
      },
      "this-month": {
        discussions: 8,
        helpfulAnswers: 14,
        schematicsUploaded: 4,
        schematicDownloads: 1580,
        showcaseLikes: 132,
      },
      "this-week": {
        discussions: 4,
        helpfulAnswers: 6,
        schematicsUploaded: 2,
        schematicDownloads: 640,
        showcaseLikes: 78,
      },
    },
  },
  {
    username: "dimas_smp",
    minecraftIgn: "DimasNusantara",
    badges: {
      "most-active": "Community Guide",
      "top-contributors": "Wiki Maintainer",
      "most-helpful": "Cross-Play Support",
      "schematic-creators": "Utility Builds",
      "popular-showcases": "Community Hubs",
    },
    metrics: {
      "all-time": {
        discussions: 34,
        helpfulAnswers: 55,
        schematicsUploaded: 3,
        schematicDownloads: 480,
        showcaseLikes: 94,
      },
      "this-month": {
        discussions: 10,
        helpfulAnswers: 19,
        schematicsUploaded: 1,
        schematicDownloads: 210,
        showcaseLikes: 34,
      },
      "this-week": {
        discussions: 3,
        helpfulAnswers: 8,
        schematicsUploaded: 1,
        schematicDownloads: 95,
        showcaseLikes: 14,
      },
    },
  },
  {
    username: "bagas_terra",
    minecraftIgn: "BagasVoxel",
    badges: {
      "most-active": "Terraforming Lead",
      "top-contributors": "Landscape Crafter",
      "most-helpful": "Palette Advisor",
      "schematic-creators": "Nether Structures",
      "popular-showcases": "Megabase Crafter",
    },
    metrics: {
      "all-time": {
        discussions: 11,
        helpfulAnswers: 19,
        schematicsUploaded: 5,
        schematicDownloads: 1605,
        showcaseLikes: 367,
      },
      "this-month": {
        discussions: 4,
        helpfulAnswers: 7,
        schematicsUploaded: 2,
        schematicDownloads: 760,
        showcaseLikes: 164,
      },
      "this-week": {
        discussions: 2,
        helpfulAnswers: 3,
        schematicsUploaded: 1,
        schematicDownloads: 310,
        showcaseLikes: 92,
      },
    },
  },
  {
    username: "kirana_craft",
    minecraftIgn: "KiranaBloom",
    badges: {
      "most-active": "Economy Trader",
      "top-contributors": "Market Architect",
      "most-helpful": "Shop Setup Helper",
      "schematic-creators": "Shop Facades",
      "popular-showcases": "Market Decor",
    },
    metrics: {
      "all-time": {
        discussions: 14,
        helpfulAnswers: 23,
        schematicsUploaded: 6,
        schematicDownloads: 1120,
        showcaseLikes: 189,
      },
      "this-month": {
        discussions: 5,
        helpfulAnswers: 9,
        schematicsUploaded: 2,
        schematicDownloads: 540,
        showcaseLikes: 76,
      },
      "this-week": {
        discussions: 2,
        helpfulAnswers: 3,
        schematicsUploaded: 1,
        schematicDownloads: 225,
        showcaseLikes: 29,
      },
    },
  },
  {
    username: "tari_pixel",
    minecraftIgn: "TariExplorer",
    badges: {
      "most-active": "Active Member",
      "top-contributors": "Survival Explorer",
      "most-helpful": "Starter Guide",
      "schematic-creators": "Starter Bases",
      "popular-showcases": "Starter Camps",
    },
    metrics: {
      "all-time": {
        discussions: 16,
        helpfulAnswers: 14,
        schematicsUploaded: 2,
        schematicDownloads: 1540,
        showcaseLikes: 112,
      },
      "this-month": {
        discussions: 6,
        helpfulAnswers: 6,
        schematicsUploaded: 1,
        schematicDownloads: 420,
        showcaseLikes: 44,
      },
      "this-week": {
        discussions: 3,
        helpfulAnswers: 2,
        schematicsUploaded: 0,
        schematicDownloads: 140,
        showcaseLikes: 19,
      },
    },
  },
];

function computeScore(
  category: LeaderboardCategoryId,
  m: LeaderboardContributionBreakdown
): number {
  switch (category) {
    case "most-active":
      return (
        m.discussions * 20 +
        m.helpfulAnswers * 15 +
        m.schematicsUploaded * 45 +
        m.showcaseLikes * 2
      );
    case "top-contributors":
      return (
        m.schematicsUploaded * 60 +
        m.helpfulAnswers * 20 +
        m.discussions * 15 +
        m.showcaseLikes * 3
      );
    case "most-helpful":
      return m.helpfulAnswers;
    case "schematic-creators":
      return m.schematicDownloads;
    case "popular-showcases":
      return m.showcaseLikes;
  }
}

export function getLeaderboardEntries(
  category: LeaderboardCategoryId,
  timeframe: LeaderboardTimeframe = "all-time"
): LeaderboardEntry[] {
  const categoryMeta =
    leaderboardCategories.find((c) => c.id === category) ?? leaderboardCategories[0];

  const unsorted = memberSeeds.map((seed) => {
    const breakdown = seed.metrics[timeframe];
    const score = computeScore(category, breakdown);

    return {
      username: seed.username,
      minecraftIgn: seed.minecraftIgn,
      score,
      scoreLabel: categoryMeta.scoreLabel,
      primaryMetric: `${breakdown.discussions} threads · ${breakdown.helpfulAnswers} answers`,
      secondaryMetric: `${breakdown.schematicsUploaded} schematics · ${breakdown.showcaseLikes} likes`,
      badge: seed.badges[category],
      breakdown,
    };
  });

  return unsorted
    .sort((a, b) => b.score - a.score)
    .map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
    }));
}

export const leaderboardDataMock: Record<LeaderboardCategoryId, LeaderboardEntry[]> = {
  "most-active": getLeaderboardEntries("most-active", "all-time"),
  "top-contributors": getLeaderboardEntries("top-contributors", "all-time"),
  "most-helpful": getLeaderboardEntries("most-helpful", "all-time"),
  "schematic-creators": getLeaderboardEntries("schematic-creators", "all-time"),
  "popular-showcases": getLeaderboardEntries("popular-showcases", "all-time"),
};
