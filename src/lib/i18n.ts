export type LocaleCode = "en" | "id";

export interface LocaleDictionary {
  brand: {
    name: string;
    parent: string;
    tagline: string;
  };
  nav: {
    home: string;
    forum: string;
    schematics: string;
    showcase: string;
    wiki: string;
    leaderboard: string;
    dashboard: string;
    login: string;
    register: string;
    searchPlaceholder: string;
  };
  demo: {
    noticeShort: string;
    serverStatusNote: string;
    backendPendingNote: string;
  };
  actions: {
    browseCommunity: string;
    exploreSchematics: string;
    copyAddress: string;
    copied: string;
    createDiscussion: string;
    uploadSchematic: string;
  };
}

export const dictionaries: Record<LocaleCode, LocaleDictionary> = {
  en: {
    brand: {
      name: "LUNEX COMMUNITY",
      parent: "LUNEX SMP",
      tagline: "Your Community. Your Creations. Your World.",
    },
    nav: {
      home: "Home",
      forum: "Forum",
      schematics: "Schematics",
      showcase: "Showcase",
      wiki: "Wiki",
      leaderboard: "Leaderboard",
      dashboard: "Dashboard",
      login: "Log in",
      register: "Register",
      searchPlaceholder: "Search forum, schematics, wiki, members...",
    },
    demo: {
      noticeShort: "Sample data preview (frontend prototype)",
      serverStatusNote:
        "Preview status using sample mock telemetry. Live server ping will connect in the backend phase.",
      backendPendingNote:
        "Frontend prototype: storage, moderation, and database persistence will connect in the backend phase.",
    },
    actions: {
      browseCommunity: "Browse Community",
      exploreSchematics: "Explore Schematics",
      copyAddress: "Copy Address",
      copied: "Address Copied",
      createDiscussion: "Create Discussion",
      uploadSchematic: "Upload Schematic",
    },
  },
  id: {
    brand: {
      name: "LUNEX COMMUNITY",
      parent: "LUNEX SMP",
      tagline: "Komunitasmu. Karyamu. Duniamu.",
    },
    nav: {
      home: "Beranda",
      forum: "Forum",
      schematics: "Skematik",
      showcase: "Galeri",
      wiki: "Wiki",
      leaderboard: "Peringkat",
      dashboard: "Dasbor",
      login: "Masuk",
      register: "Daftar",
      searchPlaceholder: "Cari forum, skematik, wiki, anggota...",
    },
    demo: {
      noticeShort: "Pratinjau data contoh (prototipe frontend)",
      serverStatusNote:
        "Status pratinjau memakai data contoh. Koneksi status server langsung akan terhubung pada fase backend.",
      backendPendingNote:
        "Prototipe frontend: penyimpanan, moderasi, dan basis data akan dihubungkan pada fase backend.",
    },
    actions: {
      browseCommunity: "Jelajahi Komunitas",
      exploreSchematics: "Lihat Skematik",
      copyAddress: "Salin Alamat",
      copied: "Alamat Disalin",
      createDiscussion: "Buat Diskusi",
      uploadSchematic: "Unggah Skematik",
    },
  },
};

export const DEFAULT_LOCALE: LocaleCode = "en";

export function getDictionary(locale: LocaleCode = DEFAULT_LOCALE): LocaleDictionary {
  return dictionaries[locale] ?? dictionaries.en;
}
