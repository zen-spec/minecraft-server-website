export const siteConfig = {
  brandName: "LUNEX COMMUNITY",
  shortWordmark: "LUNEX",
  parentBrand: "LUNEX SMP",
  tagline: "Your Community. Your Creations. Your World.",
  description:
    "The community portal for LunexSMP players across Java and Bedrock editions. Share schematics, discuss redstone farms, showcase survival builds, and read server guides.",
  localeDefault: "en" as const,
  supportedLocales: ["en", "id"] as const,
  server: {
    name: "LunexSMP Indonesia",
    region: "Asia-Pacific (Configure host & region before launch)",
    addressPlaceholder: "[CONFIGURE_SERVER_ADDRESS]",
    bedrockPortPlaceholder: 19132,
    supportedJavaVersions: "1.20.4 - 1.21.4",
    supportedBedrockVersions: "1.21.x",
    isAddressConfigured: false,
  },
  links: {
    discordPlaceholderUrl: "#discord-invite-placeholder",
    discordPlaceholderLabel: "Discord Server (Configure Link)",
    isDiscordConfigured: false,
  },
  legal: {
    copyrightHolder: "Lunex Community (LunexSMP Portal)",
    year: "2026",
    affiliationNote:
      "Frontend community portal prototype for LunexSMP. Not affiliated with Mojang or Microsoft.",
  },
  prototypeNotices: {
    globalBanner:
      "Frontend prototype: server address, live player status, and submission actions use configurable placeholders and sample catalog entries until backend integration.",
  },
} as const;
