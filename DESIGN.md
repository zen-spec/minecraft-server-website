# DESIGN.md - LunexSMP

## 1. Identitas & Arah
* **Nama Server:** LunexSMP (Indonesia Economy & Crystal PvP, Cross-play Java, PojavLauncher, Bedrock)
* **Aesthetic:** Obsidian Crystal Tactical Arena — gelap berstruktur dengan aksen terarah, menggunakan ikon item resmi Minecraft 1.21.4 (`images/*.png`) dan siluet `images/terrain.svg`.
* **Dial Antislop:** ENERGY 3 / RHYTHM 3 / MOTION 2

## 2. Palet Warna (R-29: Inti Gelap + Aksen Terarah)
* **Background Utama:** `#090b10` | **Section Alt:** `#0f131d` | **Surface Card:** `#141926` / `#1b2234`
* **Teks Primer:** `#f4f6fb` (18.2:1) | **Sekunder:** `#a8b2c7` (9.24:1) | **Dim:** `#8c97ae` (6.21:1)
* **Aksen Brand:** `#d6361f` / `#ff5a3c` (Ember Crimson)
* **Aksen Aksi / Online:** `#34d399` (Emerald, teks `#090b10` rasio 10.24:1)
* **Aksen Command & Data:** `#f5c451` (Gold, rasio 11.20:1)

## 3. Tipografi (R-06)
* **Display:** `Chakra Petch` (600, 700) — sudut geometris tegas untuk judul arena PvP.
* **Body & UI:** `Manrope` (400–700) dengan `font-variant-numeric: tabular-nums` untuk harga, port, dan jumlah pemain.
* **Code / Command:** System monospace (`ui-monospace`) tanpa beban request font ke-3.

## 4. Ritme & Gerakan (RHYTHM 3 / MOTION 2)
* **Hero:** Centerpiece terpusat dengan stage interaktif (tab edisi bergeser + live status multiplayer) dan 4 partikel ember GPU-only.
* **Fitur:** 2 kartu flagship berlawanan skala + 4 baris mekanik dengan pembatas garis tipis.
* **Interaksi:** Scroll progress bar, header glass saat scroll (dosis kaca tunggal R-10), `IntersectionObserver` scroll-reveal sekali jalan, glider pill pada toggle edisi & periode rank.
* **Aksesibilitas & Ringan:** Semua animasi mati di bawah `prefers-reduced-motion: reduce`, `content-visibility: auto` untuk bagian bawah halaman, dan nol library JS/CSS eksternal.
