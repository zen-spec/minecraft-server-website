import type { NotificationItem } from "@/types";

export const notificationsMock: NotificationItem[] = [
  {
    id: "notif-1",
    title: "New reply on Season 4 Spawn District Applications",
    description: "kirana_craft submitted Plot M-04 coordinates for review.",
    time: "18m ago",
    href: "/forum/season-4-spawn-district-applications",
    unread: true,
    kind: "reply",
  },
  {
    id: "notif-2",
    title: "Schematic milestone reached",
    description: "Obsidian Harbor Warehouse passed 1,800 sample downloads.",
    time: "2h ago",
    href: "/schematics/obsidian-harbor-warehouse",
    unread: true,
    kind: "schematic",
  },
  {
    id: "notif-3",
    title: "Upcoming event: Technical Farm Audit Clinic",
    description: "Starts Saturday at 19:30 WIB at Spawn West Workshop.",
    time: "1d ago",
    href: "/forum/tps-friendly-iron-farm-layout-1-21",
    unread: false,
    kind: "event",
  },
  {
    id: "notif-4",
    title: "Wiki update published",
    description: "Litematica Easy Place guidelines updated for Season 4.",
    time: "2d ago",
    href: "/wiki/server-rules-and-technical-limits",
    unread: false,
    kind: "system",
  },
];
