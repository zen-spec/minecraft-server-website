export interface NavLinkItem {
  label: string;
  href: string;
  description?: string;
}

export const primaryNavLinks: NavLinkItem[] = [
  { label: "Home", href: "/" },
  { label: "Forum", href: "/forum" },
  { label: "Schematics", href: "/schematics" },
  { label: "Showcase", href: "/showcase" },
  { label: "Wiki", href: "/wiki" },
  { label: "Leaderboard", href: "/leaderboard" },
];

export const footerNavigation = {
  community: [
    { label: "Home", href: "/" },
    { label: "Forum Discussions", href: "/forum" },
    { label: "Schematic Library", href: "/schematics" },
    { label: "Build Showcase", href: "/showcase" },
    { label: "Player Leaderboard", href: "/leaderboard" },
  ],
  resources: [
    { label: "Server Wiki & Guides", href: "/wiki" },
    { label: "Upload a Schematic", href: "/schematics/upload" },
    { label: "Start a Discussion", href: "/forum/create" },
    { label: "Member Dashboard", href: "/dashboard" },
  ],
  accountAndLegal: [
    { label: "Log in (Prototype)", href: "/login" },
    { label: "Create Account (Prototype)", href: "/register" },
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms of Service", href: "/terms" },
  ],
} as const;
