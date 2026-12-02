/**
 * Cloudflare Worker: DiscordSRV -> Website Live Chat Bridge (Read-Only)
 *
 * Environment Variables (set di Cloudflare Dashboard -> Settings -> Variables & Secrets):
 * - DISCORD_BOT_TOKEN  (Secret) : Token bot Discord yang ada di server (bisa pakai bot DiscordSRV atau bot khusus read-only)
 * - DISCORD_CHANNEL_ID (Text)   : ID channel Discord tempat DiscordSRV mengirim chat in-game
 * - ALLOWED_ORIGIN     (Text, opsional) : misal "https://lunexsmp.my.id" (kosongkan untuk "*")
 */

const CACHE_TTL_SECONDS = 4;
const MESSAGE_LIMIT = 30;

function corsHeaders(env) {
  return {
    'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json; charset=utf-8'
  };
}

function cleanDiscordText(text) {
  if (!text) return '';
  return text
    .replace(/<a?:([a-zA-Z0-9_]+):\d+>/g, ':$1:')
    .replace(/<@!?(\d+)>/g, '@pemain')
    .replace(/<#(\d+)>/g, '#channel')
    .replace(/<@&(\d+)>/g, '@role')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/~~(.+?)~~/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\\([~_*`|>\\])/g, '$1')
    .trim();
}

function avatarUrl(author) {
  if (!author || !author.id || !author.avatar) return '';
  return `https://cdn.discordapp.com/avatars/${author.id}/${author.avatar}.png?size=32`;
}

function normaliseMessage(msg) {
  const isWebhook = Boolean(msg.webhook_id);
  const isBot = Boolean(msg.author && msg.author.bot);

  // DiscordSRV join / leave / death / advancement biasanya dikirim sebagai embed
  if ((!msg.content || !msg.content.trim()) && Array.isArray(msg.embeds) && msg.embeds.length > 0) {
    const emb = msg.embeds[0];
    const parts = [
      emb.author && emb.author.name ? emb.author.name : '',
      emb.title || '',
      emb.description || ''
    ].filter(Boolean);
    const text = cleanDiscordText(parts.join(' — '));
    if (!text) return null;

    let kind = 'event';
    if (emb.color === 0x00ff00 || /joined the (game|server)|bergabung/i.test(text)) kind = 'join';
    else if (emb.color === 0xff0000 || /left the (game|server)|keluar/i.test(text)) kind = 'leave';
    else if (emb.color === 0x000000 || /was slain|died|blew up|fell|killed|terbunuh/i.test(text)) kind = 'death';

    return {
      id: msg.id,
      kind,
      author: '',
      avatar: (emb.author && emb.author.icon_url) || '',
      text,
      time: msg.timestamp
    };
  }

  let text = cleanDiscordText(msg.content);
  if (!text && Array.isArray(msg.attachments) && msg.attachments.length > 0) {
    text = '[mengirim gambar/lampiran]';
  }
  if (!text) return null;

  let author = (msg.author && (msg.author.global_name || msg.author.username)) || 'Pemain';
  let source = isWebhook ? 'game' : 'discord';
  let avatar = avatarUrl(msg.author);

  // Jika DiscordSRV tidak pakai webhook (format: "Rank NamaPemain » pesan")
  if (!isWebhook && isBot) {
    const match = text.match(/^([^»>:]{2,40})\s*(?:»|>|:)\s*(.+)$/);
    if (match) {
      author = match[1].trim();
      text = match[2].trim();
      source = 'game';
      avatar = '';
    }
  }

  return {
    id: msg.id,
    kind: 'chat',
    source,
    author,
    avatar,
    text,
    time: msg.timestamp
  };
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Jika di-deploy bersama Static Assets (wrangler.jsonc), hanya /api/chat yang diproses worker
    if (env.ASSETS && url.pathname !== '/api/chat') {
      return env.ASSETS.fetch(request);
    }

    const headers = corsHeaders(env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== 'GET') {
      return new Response(JSON.stringify({ error: 'method_not_allowed' }), { status: 405, headers });
    }
    const missing = [];
    if (!env.DISCORD_BOT_TOKEN) missing.push('DISCORD_BOT_TOKEN');
    if (!env.DISCORD_CHANNEL_ID) missing.push('DISCORD_CHANNEL_ID');
    if (missing.length > 0) {
      return new Response(JSON.stringify({ error: 'worker_not_configured', missing }), { status: 500, headers });
    }

    // Cache 4 detik di edge Cloudflare supaya tidak kena rate-limit Discord API
    const cache = caches.default;
    const cacheKey = new Request(new URL('/api/chat?v=1', request.url).toString());
    const cached = await cache.match(cacheKey);
    if (cached) {
      return new Response(cached.body, { status: cached.status, headers });
    }

    try {
      const apiUrl = `https://discord.com/api/v10/channels/${env.DISCORD_CHANNEL_ID}/messages?limit=${MESSAGE_LIMIT}`;
      const res = await fetch(apiUrl, {
        headers: {
          Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
          'User-Agent': 'LunexSMP-ChatBridge/1.0'
        }
      });

      if (!res.ok) {
        return new Response(
          JSON.stringify({ error: 'discord_api_error', status: res.status }),
          { status: 502, headers }
        );
      }

      const raw = await res.json();
      const messages = raw
        .map(normaliseMessage)
        .filter(Boolean)
        .reverse();

      const body = JSON.stringify({
        ok: true,
        updatedAt: new Date().toISOString(),
        messages
      });

      const response = new Response(body, {
        status: 200,
        headers: {
          ...headers,
          'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}`
        }
      });

      ctx.waitUntil(cache.put(cacheKey, response.clone()));
      return response;
    } catch {
      return new Response(JSON.stringify({ error: 'upstream_failed' }), { status: 502, headers });
    }
  }
};
