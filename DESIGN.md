# DESIGN.md - LunexSMP

## 1. Arah
* **Server:** LunexSMP, Economy & Crystal PvP Indonesia (Java, Pojav, Bedrock).
* **Prinsip:** Situs ini harus terasa seperti bagian dari Minecraft, bukan template landing page. Elemen visual diambil dari UI game: tombol bevel, slot inventory, entri daftar server di layar Multiplayer, dan splash text kuning di title screen.
* **Copy:** Bahasa santai sehari-hari ("gak", "aja", "kamu"). Kalimat pendek, langsung ke fakta. Hindari jargon marketing dan label dekoratif seperti `[01 / ...]` atau `BAGIAN // ...`.

## 2. Warna
* Latar: `#10131b`, latar seksi alternatif `#151925`, panel `#1b2030`
* Garis: `#2b3247` / `#3a4360`
* Teks: `#ecebe4`, sekunder `#a6abba`, redup `#7d8396`
* Aksen emas (link, command, angka aturan): `#f2c94c`
* Tombol utama hijau rumput: `#4e9a2f` (highlight `#6cbd45`, bayangan `#2f6519`)
* Tombol sekunder batu: `#6f7380`
* Status: online `#5bd16a`, offline `#ef5a4f`
* Hero: gradasi langit malam `#0b0e1a` → `#2a3354` dengan strip terrain pixel.

## 3. Font
* **Pixelify Sans:** logo, judul, tombol, nama rank, entri server. Ligatur dimatikan.
* **Rubik:** teks isi.
* **JetBrains Mono:** IP, port, command, harga.

## 4. Struktur halaman
1. **Top bar:** logo kristal + nav + tombol Discord.
2. **Hero:** judul "LunexSMP" + splash text acak, kotak IP dengan tab Java/Bedrock, dan kartu status dalam bentuk entri server list. Kartu status mengambil ikon, MOTD, jumlah pemain, dan kepala pemain online langsung dari API status.
3. **Fitur:** 2 fitur utama (Crystal PvP, pasar) + 4 fitur pendukung, masing-masing dengan sprite dalam slot inventory.
4. **Command:** pencarian bergaya chat bar + filter kategori. Klik baris untuk menyalin.
5. **Rank:** satu tabel (berubah jadi baris bertumpuk di HP) + toggle Permanen/30 hari. Tombol Beli menyalin pesan tiket lalu membuka Discord. Data rank ada di `script.js` (`initRanks`).
6. **Aturan:** daftar bernomor yang langsung terbaca, tanpa accordion.
7. **Cara masuk:** Java dan Bedrock berdampingan, port Bedrock disalin terpisah.

## 5. Gambar
* Ikon item & blok di `images/` menggunakan tekstur asli Minecraft 1.21.4 (PNG `image-rendering: pixelated`) agar tajam dan autentik, bukan gambar AI atau ikon buatan kasar.
* `terrain.svg` = strip bukit dengan pilar obsidian + End Crystal.
* Kalau mau menambah screenshot asli, pakai tangkapan F2 dari server, bukan render.

## 6. Gerakan
* Hanya splash text yang berdenyut dan indikator ping saat loading. Keduanya mati kalau `prefers-reduced-motion: reduce` aktif.
