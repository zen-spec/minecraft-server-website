# DESIGN.md - LunexSMP

## 1. Identitas & Karakter
* **Nama Server:** LunexSMP
* **Genre / Tipe:** Minecraft Economy PvP & Crystal PvP (CPvP) Indonesia (Java & Bedrock)
* **Karakter Visual:** Editorial Arena Tegas. Permukaan batu arang hangat (basalt), garis struktural tajam 1px tanpa efek glow neon, tanpa kartu melayang berlapis shadow lembut, dan tanpa dekorasi pil berkedip khas template AI.
* **Dial Antislop:** ENERGY 2 / RHYTHM 2 / MOTION 1

---

## 2. Palet Warna (R-29: 3 Warna Inti + 1 Aksen)
* **Inti 1 - Arang Basalt (Background & Surface):**
  * Base: `#11100f`
  * Surface / Panel: `#181614`
  * Elevated / Active Row: `#211e1b`
  * Garis Struktural: `#2e2a25` dan `#3f3933`
* **Inti 2 - Krem Kertas (Teks & Kontras Utama):**
  * Teks Primer: `#f3efe6` (rasio kontras >15:1 terhadap base)
  * Teks Sekunder: `#bdb4a7` (rasio kontras >8:1 terhadap surface)
  * Teks Redup / Label: `#968c7e` (rasio kontras >5.0:1 terhadap elevated, lolos WCAG AA)
* **Inti 3 - Pasir Hangat (Penanda Sekunder):**
  * Highlight Sekunder: `#dfc291` (rasio kontras >10:1 terhadap base)
* **1 Aksen Terarah - Merah Bara (Ember):**
  * Fill Tombol Utama: `#c73216` dengan teks `#fffaf5` (rasio kontras 5.6:1, lolos WCAG AA)
  * Teks / Garis Aksen di Latar Gelap: `#ff785a` (rasio kontras 6.8:1 terhadap surface)
* **Indikator Status Fungsional:** `#3fb950` (Online), `#e5534b` (Offline / Gangguan)

---

## 3. Tipografi (R-06)
* **Display / Judul:** `Barlow Condensed` (Google Fonts, 600/700/800)
  * *Alasan:* Proporsi kondensasi vertikal yang padat dan tegas seperti poster turnamen atau papan skor arena, membedakan identitas server dari huruf geometris/monospace generik buatan AI.
* **Konten / Body:** `Plus Jakarta Sans` (Google Fonts, 400/500/600/700)
  * *Alasan:* Nyaman dibaca untuk penjelasan mekanik, daftar hak rank, dan aturan komunitas berbahasa Indonesia dalam ukuran teks normal.
* **Teknis / IP, Port, Command, Harga:** `IBM Plex Mono` (Google Fonts, 400/500/600)
  * *Alasan:* Memisahkan karakter alamat IP (`play.lunexsmp.my.id`), port (`19132`), sintaks `/command`, dan nominal harga secara presisi serta sejajar dalam tabel.

---

## 4. Ritme Komposisi Halaman (RHYTHM 2)
Setiap seksi memiliki struktur tata letak berbeda sesuai fungsi kontennya (bukan pengulangan judul tengah + grid kartu seragam):
1. **Masthead Navigasi:** Baris tipis berbatas garis tegas dengan wordmark tipografi murni `LUNEXSMP` dan pintasan seksi langsung.
2. **Hero Split Asimetris:** Tajuk utama di kiri; panel papan koneksi langsung (status pemain live + tombol salin terpisah untuk Java dan Host/Port Bedrock) di kanan.
3. **Mekanik Inti (Ledger Bernomor):** Baris spesifikasi `01` (CPvP + slot placeholder jujur untuk screenshot F2 asli), `02` (Pasar `/ah` & `/orders` + inspektor slot hotbar in-game interaktif), dan `03` (3 kolom rata garis untuk Spawner, Team, dan RTP).
4. **Direktori Command (Gaya Bar Chat MC):** Input pencarian langsung (`/` untuk fokus) + filter kategori + daftar baris tabel tipis siap salin + empty state nyata.
5. **Studio Rank & Pembanding:** Pengalih periode Permanen/Bulanan + pemilih 8 tier di sisi kiri dengan lembar rincian lengkap & tombol salin format tiket Discord di kanan + mode tabel perbandingan penuh.
6. **Aturan Server (Split 2 Kolom):** Kolom pengantar pelaporan bug/tiket yang mengunci di kiri + daftar akordeon bernomor di kanan.
7. **Cara Gabung (2 Tab Platform):** Panduan langkah bernomor untuk Java/Pojav dan Bedrock dengan tombol salin Host dan Port `19132` terpisah agar pemain HP tidak salah tempel.

---

## 5. Gerakan & Aset (MOTION 1, R-23, R-38)
* Tidak ada animasi berulang terus-menerus (tanpa titik berkedip atau kartu melayang). Transisi dibatasi pada perubahan fokus, hover tegas, dan umpan balik salin teks, serta dimatikan otomatis saat `prefers-reduced-motion: reduce` aktif.
* Semua gambar render AI dihapus. Logo berupa wordmark teks tegas, pratinjau fitur memakai antarmuka slot in-game interaktif berbasis HTML/CSS, dan ruang tangkapan layar memakai placeholder berlabel jujur sampai pemilik menaruh screenshot F2 asli server.
