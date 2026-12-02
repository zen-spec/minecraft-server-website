# Cara Menyambungkan Chat In-Game (DiscordSRV)

Website ini membaca chat in-game lewat **Cloudflare Worker** gratis yang mengambil pesan dari channel DiscordSRV kamu. Token bot Discord disimpan aman di Cloudflare, **tidak pernah** ditaruh di kode website.

## Langkah pasang (± 5 menit)

1. **Ambil Channel ID DiscordSRV**
   * Di Discord, buka *Settings → Advanced → Developer Mode* (aktifkan).
   * Klik kanan channel chat in-game (yang tersambung dengan DiscordSRV) → **Copy Channel ID**.

2. **Siapkan Bot Token**
   * Bisa pakai **Bot Token yang sama dengan DiscordSRV**, atau buat bot baru khusus read-only (izin `View Channel` + `Read Message History` di channel chat tersebut).
   * Pastikan di Discord Developer Portal → **Bot → Privileged Gateway Intents**, opsi **Message Content Intent** sudah aktif.

3. **Deploy ke Cloudflare Workers (Gratis)**
   * Login ke [dash.cloudflare.com](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Create Worker**.
   * Beri nama (misal `lunex-chat`) → klik **Deploy** → klik **Edit code**.
   * Hapus isi default, lalu tempel seluruh isi file [`chat-worker.js`](chat-worker.js) → klik **Deploy**.

4. **Tambahkan Environment Variables**
   * Di halaman Worker kamu, buka **Settings → Variables and Secrets** → tambahkan:
     * `DISCORD_BOT_TOKEN` (tipe **Secret**): isi dengan token bot Discord.
     * `DISCORD_CHANNEL_ID` (tipe **Text**): isi dengan Channel ID dari langkah 1.
     * *(Opsional)* `ALLOWED_ORIGIN` (tipe **Text**): isi domain website kamu, misal `https://lunexsmp.my.id`.

5. **Sambungkan ke Website**
   * Salin URL Worker kamu (contoh: `https://lunex-chat.nama-akun.workers.dev`).
   * Buka file `script.js` di baris paling atas, isi konstanta `CHAT_API_URL`:
     ```js
     const CHAT_API_URL = 'https://lunex-chat.nama-akun.workers.dev';
     ```
   * Commit & push. Kotak **Chat in-game** di website akan langsung menampilkan chat live (auto-refresh setiap 5 detik).
