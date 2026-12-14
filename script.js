const HOST = 'play.lunexsmp.my.id';
const DISCORD_URL = 'https://dc.lunexsmp.my.id';
const CHAT_API_URL = 'https://minecraft-server-website.zenitymd.workers.dev/api/chat';

document.addEventListener('DOMContentLoaded', () => {
  const toast = makeToast();
  initScrollMotion();
  initCopy(toast);
  initSplash();
  initEditionTabs();
  initStatus();
  initLiveChat();
  initCommands();
  initRanks(toast);
  initMenu();
});

function initScrollMotion() {
  const progress = document.getElementById('scroll-progress');
  const topbar = document.getElementById('topbar');
  let ticking = false;

  function updateScroll() {
    ticking = false;
    const y = window.scrollY || window.pageYOffset || 0;
    if (topbar) topbar.classList.toggle('is-scrolled', y > 24);
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progress.style.transform = `scaleX(${ratio})`;
    }
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateScroll);
    }
  }, { passive: true });
  updateScroll();

  const targets = document.querySelectorAll('[data-reveal]');
  if (!targets.length) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -36px 0px' });

  targets.forEach((el) => observer.observe(el));
}

function makeToast() {
  const el = document.getElementById('toast');
  let timer;
  return (text) => {
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => el.classList.remove('show'), 2500);
  };
}

function fallbackCopy(text) {
  return new Promise((resolve, reject) => {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    ok ? resolve() : reject(new Error('copy failed'));
  });
}

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  }
  return fallbackCopy(text);
}

function initCopy(toast) {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.js-copy');
    if (!btn) return;
    const value = btn.dataset.copy;
    if (!value) return;

    copyText(value)
      .then(() => {
        toast(`Disalin: ${value}`);
        if (btn.classList.contains('cmd')) {
          btn.classList.add('is-copied');
          setTimeout(() => btn.classList.remove('is-copied'), 1400);
        } else {
          const label = btn.querySelector('span') || btn;
          const original = label.textContent;
          label.textContent = 'Tersalin';
          btn.disabled = true;
          setTimeout(() => {
            label.textContent = original;
            btn.disabled = false;
          }, 1400);
        }
      })
      .catch(() => toast(`Gagal menyalin. Ketik manual: ${value}`));
  });
}

function initSplash() {
  const el = document.getElementById('splash');
  if (!el) return;
  const lines = [
    'Crystal tanpa delay!',
    'Bisa dari HP!',
    'Jangan combat log!',
    '/ah dulu, baru PvP!',
    'Spawner ditumpuk!',
    'Java + Bedrock!',
    'Anchor juga boleh!',
    'Lapor bug dapat hadiah!'
  ];
  el.textContent = lines[Math.floor(Math.random() * lines.length)];
}

function initEditionTabs() {
  const wrap = document.querySelector('.edition-switch');
  const tabs = Array.from(document.querySelectorAll('.ip-tab'));
  const panels = Array.from(document.querySelectorAll('[data-edition-panel]'));
  if (!tabs.length) return;

  function activate(tab) {
    const edition = tab.dataset.edition;
    if (wrap) wrap.dataset.active = edition;
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
    panels.forEach((p) => { p.hidden = p.dataset.editionPanel !== edition; });
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const next = tabs[(idx + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus();
      activate(next);
    });
  });
}
function initCommands() {
  const input = document.getElementById('cmd-search');
  const chips = Array.from(document.querySelectorAll('.chip'));
  const items = Array.from(document.querySelectorAll('#cmd-list li'));
  const empty = document.getElementById('cmd-empty');
  const reset = document.getElementById('cmd-reset');
  if (!input || !items.length) return;

  let cat = 'all';

  function apply() {
    const q = input.value.trim().toLowerCase().replace(/^\/+/, '');
    let shown = 0;
    items.forEach((li) => {
      const text = `${li.dataset.k} ${li.textContent}`.toLowerCase();
      const visible = (cat === 'all' || li.dataset.cat === cat) && (!q || text.includes(q));
      li.hidden = !visible;
      if (visible) shown += 1;
    });
    if (empty) empty.hidden = shown > 0;
  }

  function setCat(next) {
    cat = next;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.cat === cat)));
    apply();
  }

  input.addEventListener('input', apply);
  chips.forEach((c) => c.addEventListener('click', () => setCat(c.dataset.cat)));
  if (reset) {
    reset.addEventListener('click', () => {
      input.value = '';
      setCat('all');
      input.focus();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = document.activeElement;
    if (el && (el.matches('input, textarea, select') || el.isContentEditable)) return;
    e.preventDefault();
    input.focus();
  });
}

function initRanks(toast) {
  const ranks = [
    { name: 'Nova', color: '#7fd6ff', perm: 30000, month: 10000, homes: 10, orders: 3, mult: '1.1x', cash: '5 jt', perks: 'Kit Nova, /ec, /hat, +4 shard' },
    { name: 'Nova+', color: '#5fb8ff', perm: 70000, month: 20000, homes: 20, orders: 5, mult: '1.15x', cash: '12 jt', perks: 'Kit Nova+, /nick, /wb, +8 shard' },
    { name: 'Apex', color: '#6cdb6c', perm: 80000, month: 25000, homes: 30, orders: 7, mult: '1.2x', cash: '30 jt', perks: 'Kit Apex, /anvil, /fly, +12 shard' },
    { name: 'Custom', color: '#ff9ad5', perm: 90000, month: 30000, homes: 30, orders: 7, mult: '1.2x', cash: '30 jt', perks: 'Semua isi Apex + prefix buatan sendiri' },
    { name: 'Vortex', color: '#ffb347', perm: 120000, month: 40000, homes: 40, orders: 10, mult: '1.3x', cash: '65 jt', perks: 'Kit Vortex, /repair, /nickcolor, +16 shard' },
    { name: 'Zenith', color: '#ffe066', perm: 200000, month: 65000, homes: 50, orders: 13, mult: '1.35x', cash: '150 jt', perks: 'Drill 3x3, /repair all, /craft, /itemname, +20 shard' },
    { name: 'Eclipse', color: '#ff6b5e', perm: 350000, month: 115000, homes: 60, orders: 16, mult: '1.4x', cash: '400 jt', perks: 'Kapak auto-sell, Drill 3x3, /flyspeed, +24 shard' },
    { name: 'Infinity', color: '#f4f6fb', perm: 500000, month: 165000, homes: 70, orders: 20, mult: '1.5x', cash: '1 M', perks: 'Kit Infinity, Drill + kapak auto-sell, tiket prioritas, +28 shard' }
  ];

  const body = document.getElementById('rank-body');
  const toggleWrap = document.querySelector('.period-toggle');
  const toggles = Array.from(document.querySelectorAll('.toggle-btn'));
  if (!body) return;

  let period = 'perm';
  const rupiah = (n) => `Rp${n.toLocaleString('id-ID')}`;

  function render() {
    body.innerHTML = '';
    ranks.forEach((r, i) => {
      const price = period === 'perm' ? rupiah(r.perm) : `${rupiah(r.month)}/bln`;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <th scope="row" class="rank-name"></th>
        <td class="rank-price"></td>
        <td class="rank-num" data-label="Home"></td>
        <td class="rank-num" data-label="Order"></td>
        <td class="rank-num" data-label="Sell"></td>
        <td class="rank-num" data-label="Saldo Awal"></td>
        <td class="rank-perks"></td>
        <td><button type="button" class="btn btn-emerald btn-sm" data-rank="${i}">Beli</button></td>`;
      const cells = tr.children;
      cells[0].textContent = r.name;
      cells[0].style.color = r.color;
      cells[1].textContent = price;
      cells[2].textContent = r.homes;
      cells[3].textContent = r.orders;
      cells[4].textContent = r.mult;
      cells[5].textContent = r.cash;
      cells[6].textContent = r.perks;
      body.appendChild(tr);
    });
  }

  toggles.forEach((btn) => {
    btn.addEventListener('click', () => {
      period = btn.dataset.period;
      if (toggleWrap) toggleWrap.dataset.active = period;
      toggles.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      render();
    });
  });

  body.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-rank]');
    if (!btn) return;
    const r = ranks[Number(btn.dataset.rank)];
    const label = period === 'perm' ? `permanen, ${rupiah(r.perm)}` : `30 hari, ${rupiah(r.month)}`;
    const msg = `Halo admin, mau beli rank ${r.name} (${label}). Nickname: `;
    copyText(msg)
      .then(() => {
        toast(`Pesan untuk rank ${r.name} disalin. Tempel di tiket Discord.`);
        window.open(DISCORD_URL, '_blank', 'noopener');
      })
      .catch(() => window.open(DISCORD_URL, '_blank', 'noopener'));
  });

  render();
}

function initMenu() {
  const btn = document.getElementById('menu-btn');
  const nav = document.getElementById('nav');
  const topbar = document.getElementById('topbar');
  if (!btn || !nav) return;

  const close = () => {
    nav.classList.remove('open');
    if (topbar) topbar.classList.remove('is-menu-open');
    btn.setAttribute('aria-expanded', 'false');
  };

  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    if (topbar) topbar.classList.toggle('is-menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
  });
  nav.addEventListener('click', (e) => {
    if (e.target.closest('a')) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      close();
      btn.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (nav.classList.contains('open') && !nav.contains(e.target) && !btn.contains(e.target)) {
      close();
    }
  });
}

function initStatus() {
  const icon = document.getElementById('server-icon');
  const count = document.getElementById('player-count');
  const motd = document.getElementById('server-motd');
  const ping = document.getElementById('ping');
  const time = document.getElementById('status-time');
  const refreshBtn = document.getElementById('btn-refresh');
  const headsWrap = document.getElementById('online-heads');
  const headsList = document.getElementById('heads-list');
  const defaultIcon = icon ? icon.getAttribute('src') : '';
  let busy = false;

  async function getJson(url) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error(res.status);
      return await res.json();
    } finally {
      clearTimeout(t);
    }
  }

  // mcstatus.io and mcsrvstat.us return slightly different shapes; normalise both.
  function normalise(data) {
    const players = data.players || {};
    const list = Array.isArray(players.list) ? players.list : [];
    let motdText = '';
    if (data.motd) {
      if (typeof data.motd.clean === 'string') motdText = data.motd.clean;
      else if (Array.isArray(data.motd.clean)) motdText = data.motd.clean.join('\n');
    }
    return {
      online: Boolean(data.online),
      now: typeof players.online === 'number' ? players.online : 0,
      max: typeof players.max === 'number' ? players.max : 0,
      motd: motdText.trim(),
      icon: typeof data.icon === 'string' && data.icon.startsWith('data:image/png;base64,') ? data.icon : '',
      names: list
        .map((p) => p.name_clean || p.name || '')
        .filter((n) => /^[A-Za-z0-9_.]{2,20}$/.test(n))
    };
  }

  async function query() {
    const results = await Promise.allSettled([
      getJson(`https://api.mcstatus.io/v2/status/java/${HOST}`),
      getJson(`https://api.mcsrvstat.us/3/${HOST}`)
    ]);
    const ok = results.filter((r) => r.status === 'fulfilled').map((r) => normalise(r.value));
    if (!ok.length) throw new Error('no response');
    return ok.find((r) => r.online) || ok[0];
  }

  function renderHeads(names) {
    if (!headsWrap || !headsList) return;
    headsList.innerHTML = '';
    if (!names.length) {
      headsWrap.hidden = true;
      return;
    }
    const shown = names.slice(0, 14);
    shown.forEach((name) => {
      const li = document.createElement('li');
      const img = document.createElement('img');
      img.src = `https://mc-heads.net/avatar/${encodeURIComponent(name)}/28`;
      img.alt = name;
      img.title = name;
      img.width = 28;
      img.height = 28;
      img.loading = 'lazy';
      li.appendChild(img);
      headsList.appendChild(li);
    });
    if (names.length > shown.length) {
      const li = document.createElement('li');
      li.className = 'more';
      li.textContent = `+${names.length - shown.length}`;
      headsList.appendChild(li);
    }
    headsWrap.hidden = false;
  }

  function stamp() {
    const d = new Date();
    return `Dicek ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  async function refresh() {
    if (busy) return;
    busy = true;
    if (refreshBtn) { refreshBtn.disabled = true; refreshBtn.classList.add('is-busy'); }
    ping.dataset.state = 'loading';

    try {
      const s = await query();
      if (s.online) {
        ping.dataset.state = 'online';
        count.textContent = s.max ? `${s.now}/${s.max} pemain` : `${s.now} online`;
        motd.textContent = s.motd || 'Server online. Gas masuk.';
        if (s.icon && icon) icon.src = s.icon;
        renderHeads(s.names);
      } else {
        ping.dataset.state = 'offline';
        count.textContent = 'Offline';
        motd.textContent = 'Server sedang offline atau maintenance. Cek info di Discord.';
        if (icon) icon.src = defaultIcon;
        renderHeads([]);
      }
      time.textContent = stamp();
    } catch {
      ping.dataset.state = 'offline';
      count.textContent = 'Tidak terbaca';
      motd.textContent = 'Status tidak terbaca dari sini. Coba langsung masuk dari Minecraft.';
      time.textContent = 'Gagal ngecek';
      renderHeads([]);
    } finally {
      busy = false;
      if (refreshBtn) { refreshBtn.disabled = false; refreshBtn.classList.remove('is-busy'); }
    }
  }

  if (!ping || !count || !motd) return;
  if (refreshBtn) refreshBtn.addEventListener('click', refresh);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refresh();
  });
  refresh();
  setInterval(refresh, 60000);
}


function initLiveChat() {
  const log = document.getElementById('chat-log');
  const dot = document.getElementById('chat-dot');
  const statusEl = document.getElementById('chat-status-text');
  const updatedEl = document.getElementById('chat-updated');
  const pauseBtn = document.getElementById('chat-pause');
  const refreshBtn = document.getElementById('chat-refresh');
  if (!log || !dot || !statusEl) return;

  const endpoint = CHAT_API_URL.trim();
  if (!endpoint) {
    dot.dataset.state = 'idle';
    statusEl.textContent = 'Belum terhubung';
    log.innerHTML = '';
    const p = document.createElement('p');
    p.className = 'mc-empty';
    p.textContent = 'Chat in-game belum disambungkan ke bridge DiscordSRV. Sambil nunggu, pantau obrolan langsung di Discord.';
    log.appendChild(p);
    return;
  }

  if (pauseBtn) pauseBtn.hidden = false;
  if (refreshBtn) refreshBtn.hidden = false;

  let paused = false;
  let busy = false;
  let lastKey = '';

  function formatHour(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function renderMessages(messages) {
    const key = messages.map((m) => m.id).join(',');
    if (key === lastKey) return;
    const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 48;
    const firstRender = lastKey === '';
    lastKey = key;

    log.innerHTML = '';
    if (!messages.length) {
      const p = document.createElement('p');
      p.className = 'mc-empty';
      p.textContent = 'Belum ada chat terbaru di channel.';
      log.appendChild(p);
      return;
    }

    messages.forEach((m) => {
      const row = document.createElement('div');
      row.className = 'mc-line';
      if (m.kind && m.kind !== 'chat') {
        row.classList.add('mc-line-event', `mc-line-${m.kind}`);
      }

      const time = document.createElement('span');
      time.className = 'mc-time';
      time.textContent = formatHour(m.time);
      row.appendChild(time);

      if (m.kind === 'chat') {
        const avatarSrc = m.avatar || (/^[A-Za-z0-9_.]{2,20}$/.test(m.author || '')
          ? `https://mc-heads.net/avatar/${encodeURIComponent(m.author)}/18`
          : '');
        if (avatarSrc) {
          const img = document.createElement('img');
          img.className = 'mc-head';
          img.src = avatarSrc;
          img.alt = '';
          img.width = 18;
          img.height = 18;
          img.loading = 'lazy';
          row.appendChild(img);
        }
      }

      const body = document.createElement('span');
      body.className = 'mc-body';

      if (m.kind === 'chat') {
        if (m.source === 'discord') {
          const tag = document.createElement('span');
          tag.className = 'mc-tag';
          tag.textContent = 'DC';
          body.appendChild(tag);
        }
        const author = document.createElement('span');
        author.className = 'mc-author';
        author.textContent = `<${m.author}>`;
        body.appendChild(author);
        body.appendChild(document.createTextNode(m.text));
      } else {
        body.textContent = m.text;
      }

      row.appendChild(body);
      log.appendChild(row);
    });

    if (firstRender || atBottom) {
      log.scrollTop = log.scrollHeight;
    }
  }

  async function pull() {
    if (busy || paused) return;
    busy = true;
    if (refreshBtn) refreshBtn.disabled = true;

    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    try {
      const res = await fetch(endpoint, { signal: ctrl.signal });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error === 'worker_not_configured') {
          dot.dataset.state = 'idle';
          statusEl.textContent = 'Menunggu konfigurasi bot Discord';
          log.innerHTML = '';
          const p = document.createElement('p');
          p.className = 'mc-empty';
          p.textContent = 'Bridge aktif, tinggal isi DISCORD_BOT_TOKEN dan DISCORD_CHANNEL_ID di Cloudflare Workers.';
          log.appendChild(p);
          return;
        }
        throw new Error(res.status);
      }
      renderMessages(Array.isArray(data.messages) ? data.messages : []);
      dot.dataset.state = 'live';
      statusEl.textContent = 'Live · refresh tiap 5 detik';
      if (updatedEl) {
        const d = new Date();
        updatedEl.textContent = `Update ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
      }
    } catch {
      dot.dataset.state = 'error';
      statusEl.textContent = 'Gagal memuat chat';
    } finally {
      clearTimeout(t);
      busy = false;
      if (refreshBtn) refreshBtn.disabled = false;
    }
  }

  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      paused = !paused;
      pauseBtn.textContent = paused ? 'Lanjut' : 'Jeda';
      if (paused) {
        dot.dataset.state = 'paused';
        statusEl.textContent = 'Dijeda';
      } else {
        pull();
      }
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      const wasPaused = paused;
      paused = false;
      pull().finally(() => { paused = wasPaused; });
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !paused) pull();
  });

  pull();
  setInterval(() => {
    if (document.visibilityState === 'visible' && !paused) pull();
  }, 5000);
}

