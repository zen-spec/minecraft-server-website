# Cara Menyalakan Chat In-Game (DiscordSRV + Cloudflare Workers)

Repo ini sudah dikonfigurasi dengan [`wrangler.jsonc`](../wrangler.jsonc) sehingga Cloudflare Workers otomatis menjalankan:
* Website statis di `/`
* Bridge live chat DiscordSRV di `/api/chat`

Kamu **tidak perlu** membuat Worker terpisah. Cukup isi 2 variabel di Cloudflare Dashboard:

1. Buka Cloudflare Dashboard → **Workers & Pages** → pilih project **`minecraft-server-website`**.
2. Masuk ke **Settings → Variables and Secrets** → tambahkan:
   * `DISCORD_BOT_TOKEN` (tipe **Secret**): token bot Discord (bisa pakai token bot DiscordSRV; pastikan **Message Content Intent** aktif di Discord Developer Portal).
   * `DISCORD_CHANNEL_ID` (tipe **Text**): Channel ID dari channel chat in-game DiscordSRV (klik kanan channel di Discord → *Copy Channel ID*).
3. Klik **Save and Deploy**. Selesai! Buka website kamu dan chat in-game akan langsung tampil live.
