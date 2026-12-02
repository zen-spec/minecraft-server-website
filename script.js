document.addEventListener('DOMContentLoaded', () => {
  const showToast = createToastController();
  initClipboard(showToast);
  initServerStatus();
  initGuiInspector();
  initCommandDirectory();
  initRankStudio(showToast);
  initRulesAccordion();
  initJoinTabs();
  initMobileNav();
});

function createToastController() {
  const toast = document.getElementById('copy-toast');
  const messageEl = document.getElementById('toast-message');
  let timerId = null;

  return function showToast(text) {
    if (!toast || !messageEl) return;
    messageEl.textContent = text;
    toast.classList.add('is-visible');
    if (timerId) clearTimeout(timerId);
    timerId = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 3000);
  };
}

function copyTextToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise((resolve, reject) => {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      const ok = document.execCommand('copy');
      document.body.removeChild(area);
      if (ok) resolve();
      else reject(new Error('copy_failed'));
    } catch (err) {
      document.body.removeChild(area);
      reject(err);
    }
  });
}

function initClipboard(showToast) {
  document.addEventListener('click', (event) => {
    const btn = event.target.closest('.js-copy-btn');
    if (!btn || btn.disabled) return;

    const value = btn.getAttribute('data-copy');
    if (!value) return;

    const defaultLabel = btn.getAttribute('data-label') || btn.textContent.trim();

    copyTextToClipboard(value)
      .then(() => {
        btn.textContent = 'Tersalin';
        btn.disabled = true;
        showToast(`Disalin ke clipboard: ${value}`);
        setTimeout(() => {
          btn.textContent = defaultLabel;
          btn.disabled = false;
        }, 1500);
      })
      .catch(() => {
        showToast(`Salin manual teks ini: ${value}`);
      });
  });
}

function initServerStatus() {
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');
  const playerCount = document.getElementById('player-count');
  const versionLabel = document.getElementById('server-version-label');
  const updatedAt = document.getElementById('status-updated-at');
  const capacityFill = document.getElementById('capacity-fill');
  const capacityTrack = document.getElementById('capacity-track');
  const btnRefresh = document.getElementById('btn-refresh-status');
  const btnRetry = document.getElementById('btn-retry-status');
  const iconSvg = document.getElementById('icon-refresh-svg');
  const errorBox = document.getElementById('telemetry-error-box');
  const errorMsg = document.getElementById('telemetry-error-msg');

  const host = 'play.lunexsmp.my.id';
  const POLL_MS = 45000;
  let isFetching = false;
  let pollTimer = null;

  function formatTimeNow() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return `Dicek ${hh}:${mm}`;
  }

  async function fetchJsonWithTimeout(url, ms) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), ms);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP_${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  // Race two public Minecraft status endpoints so a slow provider never blocks the UI,
  // while distinguishing a genuine offline response from a total network failure.
  async function queryStatus() {
    const endpoints = [
      `https://api.mcstatus.io/v2/status/java/${host}`,
      `https://api.mcsrvstat.us/3/${host}`
    ];

    const settled = await Promise.allSettled(
      endpoints.map((url) => fetchJsonWithTimeout(url, 4500))
    );

    const validPayloads = settled
      .filter((item) => item.status === 'fulfilled' && item.value && typeof item.value === 'object')
      .map((item) => item.value);

    if (validPayloads.length === 0) {
      throw new Error('ALL_ENDPOINTS_FAILED');
    }

    const onlinePayload = validPayloads.find((p) => Boolean(p.online));
    const chosen = onlinePayload || validPayloads[0];

    return {
      online: Boolean(chosen.online),
      onlinePlayers: chosen.players && typeof chosen.players.online === 'number' ? chosen.players.online : 0,
      maxPlayers: chosen.players && typeof chosen.players.max === 'number' ? chosen.players.max : 100
    };
  }

  function setBusy(busy) {
    isFetching = busy;
    if (btnRefresh) btnRefresh.disabled = busy;
    if (btnRetry) btnRetry.disabled = busy;
    if (iconSvg) iconSvg.classList.toggle('is-spinning', busy);
  }

  async function refresh() {
    if (isFetching) return;
    setBusy(true);
    if (statusDot) statusDot.className = 'status-dot is-loading';
    if (statusText) statusText.textContent = 'Mengecek status play.lunexsmp.my.id...';

    try {
      const result = await queryStatus();
      if (errorBox) errorBox.hidden = true;
      if (updatedAt) updatedAt.textContent = formatTimeNow();

      if (result.online) {
        if (statusDot) statusDot.className = 'status-dot is-online';
        const maxSafe = result.maxPlayers > 0 ? result.maxPlayers : 100;

        if (result.onlinePlayers === 0) {
          if (statusText) statusText.textContent = 'Server Online (Arena Sedang Kosong)';
          if (playerCount) playerCount.textContent = `0 / ${maxSafe} Pemain`;
          if (capacityFill) capacityFill.style.width = '0%';
        } else {
          if (statusText) statusText.textContent = 'Server Online & Siap Masuk';
          if (playerCount) playerCount.textContent = `${result.onlinePlayers} / ${maxSafe} Pemain Aktif`;
          const pct = Math.min(100, Math.max(4, Math.round((result.onlinePlayers / maxSafe) * 100)));
          if (capacityFill) capacityFill.style.width = `${pct}%`;
        }

        if (capacityTrack) {
          capacityTrack.setAttribute('aria-valuenow', String(result.onlinePlayers));
          capacityTrack.setAttribute('aria-valuemax', String(maxSafe));
        }
        if (versionLabel) versionLabel.textContent = '1.20 - 1.21+';
      } else {
        if (statusDot) statusDot.className = 'status-dot is-offline';
        if (statusText) statusText.textContent = 'Server Sedang Offline / Maintenance';
        if (playerCount) playerCount.textContent = '0 Pemain Terhubung';
        if (capacityFill) capacityFill.style.width = '0%';
        if (capacityTrack) capacityTrack.setAttribute('aria-valuenow', '0');
      }
    } catch {
      if (statusDot) statusDot.className = 'status-dot is-offline';
      if (statusText) statusText.textContent = 'Status Belum Dapat Dimuat';
      if (playerCount) playerCount.textContent = 'Cek langsung lewat klien Minecraft';
      if (capacityFill) capacityFill.style.width = '0%';
      if (updatedAt) updatedAt.textContent = 'Gangguan API';
      if (errorMsg) errorMsg.textContent = 'Tidak dapat terhubung ke layanan pengecek status publik.';
      if (errorBox) errorBox.hidden = false;
    } finally {
      setBusy(false);
    }
  }

  function triggerManualRefresh() {
    if (pollTimer) clearInterval(pollTimer);
    refresh();
    pollTimer = setInterval(refresh, POLL_MS);
  }

  if (btnRefresh) btnRefresh.addEventListener('click', triggerManualRefresh);
  if (btnRetry) btnRetry.addEventListener('click', triggerManualRefresh);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refresh();
  });

  refresh();
  pollTimer = setInterval(refresh, POLL_MS);
}

function initGuiInspector() {
  const items = [
    {
      name: 'End Crystal & Anchor',
      source: 'Kategori: PvP Utama',
      desc: 'Senjata utama pertarungan berisiko tinggi di LunexSMP. Bisa dipakai di area PvP terbuka maupun latihan bebas risiko di dalam menu duel.',
      cmd: '/duels'
    },
    {
      name: 'Stacking Spawner',
      source: 'Kategori: Grinding Markas',
      desc: 'Puluhan spawner mob digabung ke dalam satu blok tunggal supaya hasil drop tetap deras tanpa membuat FPS turun akibat tumpukan entitas.',
      cmd: '/spawner'
    },
    {
      name: 'Kristal Shard',
      source: 'Kategori: Mata Uang Kedua',
      desc: 'Mata uang khusus di luar saldo uang biasa. Dipakai untuk menebus perlengkapan tempur dan item pilihan di katalog kristal.',
      cmd: '/shard'
    },
    {
      name: 'Buku Lelang & Order',
      source: 'Kategori: Pasar Pemain',
      desc: 'Jual barang hasil tambang secara terbuka di Auction House atau pasang antrean beli otomatis bahkan ketika kamu sedang offline.',
      cmd: '/ah'
    },
    {
      name: 'Alat Tambang Drill 3x3',
      source: 'Kategori: Fasilitas Rank Zenith+',
      desc: 'Beliung khusus yang menghancurkan area batu 3x3 sekaligus dalam sekali ayun untuk mempercepat pembukaan lahan base bawah tanah.',
      cmd: '/craft'
    },
    {
      name: 'Kapak Auto-Sell',
      source: 'Kategori: Fasilitas Rank Eclipse+',
      desc: 'Peralatan tebang yang langsung menguangkan hasil panen mengikuti pengali harga jual rank hingga 1.5x tanpa perlu bolak-balik mengetik command.',
      cmd: '/sellhand'
    }
  ];

  const tabs = Array.from(document.querySelectorAll('.gui-slot-btn'));
  const panel = document.getElementById('gui-lore-panel');
  const nameEl = document.getElementById('lore-name');
  const sourceEl = document.getElementById('lore-source');
  const descEl = document.getElementById('lore-desc');
  const cmdEl = document.getElementById('lore-cmd');
  const copyBtn = document.getElementById('btn-copy-lore-cmd');

  if (!tabs.length || !panel) return;

  function selectSlot(index, focusTab) {
    const item = items[index];
    if (!item) return;

    tabs.forEach((tab, idx) => {
      const active = idx === index;
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.tabIndex = active ? 0 : -1;
    });

    panel.setAttribute('aria-labelledby', tabs[index].id);
    if (nameEl) nameEl.textContent = item.name;
    if (sourceEl) sourceEl.textContent = item.source;
    if (descEl) descEl.textContent = item.desc;
    if (cmdEl) cmdEl.textContent = item.cmd;
    if (copyBtn) {
      copyBtn.setAttribute('data-copy', item.cmd);
      copyBtn.setAttribute('aria-label', `Salin command ${item.cmd}`);
    }

    if (focusTab) tabs[index].focus();
  }

  tabs.forEach((tab, idx) => {
    tab.tabIndex = idx === 0 ? 0 : -1;
    tab.addEventListener('click', () => selectSlot(idx, false));
    tab.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        selectSlot((idx + 1) % tabs.length, true);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        selectSlot((idx - 1 + tabs.length) % tabs.length, true);
      } else if (event.key === 'Home') {
        event.preventDefault();
        selectSlot(0, true);
      } else if (event.key === 'End') {
        event.preventDefault();
        selectSlot(tabs.length - 1, true);
      }
    });
  });
}

function initCommandDirectory() {
  const searchInput = document.getElementById('cmd-search-input');
  const clearBtn = document.getElementById('btn-clear-search');
  const resetBtn = document.getElementById('btn-reset-cmd');
  const countEl = document.getElementById('cmd-result-count');
  const ledgerEl = document.getElementById('cmd-ledger');
  const emptyEl = document.getElementById('cmd-empty-state');
  const filterChips = Array.from(document.querySelectorAll('.filter-chip'));
  const rows = Array.from(document.querySelectorAll('#cmd-ledger .cmd-row'));

  if (!searchInput || !rows.length) return;

  let activeCategory = 'all';

  function applyFilter() {
    const rawQuery = searchInput.value.trim().toLowerCase();
    const cleanQuery = rawQuery.replace(/^\/+/, '');
    if (clearBtn) clearBtn.hidden = rawQuery.length === 0;

    let visibleCount = 0;

    rows.forEach((row) => {
      const cat = row.getAttribute('data-category') || '';
      const haystack = `${row.getAttribute('data-keywords') || ''} ${row.textContent}`.toLowerCase();
      const matchesCat = activeCategory === 'all' || cat === activeCategory;
      const matchesQuery = cleanQuery === '' || haystack.includes(cleanQuery);
      const show = matchesCat && matchesQuery;
      row.hidden = !show;
      if (show) visibleCount += 1;
    });

    if (countEl) {
      countEl.textContent = `Menampilkan ${visibleCount} dari ${rows.length} command`;
    }
    if (ledgerEl) ledgerEl.style.display = visibleCount === 0 ? 'none' : '';
    if (emptyEl) emptyEl.hidden = visibleCount > 0;
  }

  searchInput.addEventListener('input', applyFilter);

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      searchInput.value = '';
      applyFilter();
      searchInput.focus();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      searchInput.value = '';
      activeCategory = 'all';
      filterChips.forEach((chip) => {
        const isAll = chip.getAttribute('data-cmd-cat') === 'all';
        chip.classList.toggle('is-active', isAll);
        chip.setAttribute('aria-pressed', isAll ? 'true' : 'false');
      });
      applyFilter();
      searchInput.focus();
    });
  }

  filterChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      activeCategory = chip.getAttribute('data-cmd-cat') || 'all';
      filterChips.forEach((c) => {
        const active = c === chip;
        c.classList.toggle('is-active', active);
        c.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      applyFilter();
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== '/') return;
    const tag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || (document.activeElement && document.activeElement.isContentEditable)) {
      return;
    }
    event.preventDefault();
    searchInput.focus();
  });
}

function initRankStudio(showToast) {
  const ranks = [
    {
      id: 'nova',
      code: 'TIER 01 // PEMULA',
      name: 'Nova',
      tagline: 'Paket pembuka untuk akses penyimpanan Ender Chest portabel dan kuota 10 titik markas.',
      permPrice: 30000,
      monthPrice: 10000,
      homes: 10,
      orders: 3,
      shards: 4,
      cashMillions: 5,
      cashLabel: '5 Juta',
      mult: 1.1,
      perks: [
        'Kit Tempur Nova',
        'Buka Ender Chest dari mana saja (/ec)',
        'Pasang blok pilihan di kepala (/hat)'
      ]
    },
    {
      id: 'nova-plus',
      code: 'TIER 02 // MENENGAH AWAL',
      name: 'Nova+',
      tagline: 'Tambahan kuota 20 rumah serta akses meja kerja portabel tanpa perlu menaruh blok.',
      permPrice: 70000,
      monthPrice: 20000,
      homes: 20,
      orders: 5,
      shards: 8,
      cashMillions: 12,
      cashLabel: '12 Juta',
      mult: 1.15,
      perks: [
        'Seluruh hak akses Rank Nova (/ec, /hat)',
        'Kit Tempur Nova+',
        'Ganti nama panggilan di obrolan (/nick)',
        'Meja kerja crafting portabel (/wb)'
      ]
    },
    {
      id: 'apex',
      code: 'TIER 03 // KOMPETITIF',
      name: 'Apex',
      tagline: 'Membuka paron tempa virtual dan izin terbang santai untuk membangun markas.',
      permPrice: 80000,
      monthPrice: 25000,
      homes: 30,
      orders: 7,
      shards: 12,
      cashMillions: 30,
      cashLabel: '30 Juta',
      mult: 1.2,
      perks: [
        'Seluruh hak akses Rank Nova+ (/ec, /nick, /wb)',
        'Kit Tempur Apex',
        'Anvil virtual dari mana saja (/anvil)',
        'Mode terbang di area non-combat (/fly)'
      ]
    },
    {
      id: 'custom',
      code: 'TIER 04 // IDENTITAS KHUSUS',
      name: 'Custom (Nama Sendiri)',
      tagline: 'Kuota setara Apex ditambah kebebasan membuat teks prefix dan warna hex sendiri.',
      permPrice: 90000,
      monthPrice: 30000,
      homes: 30,
      orders: 7,
      shards: 12,
      cashMillions: 30,
      cashLabel: '30 Juta',
      mult: 1.2,
      perks: [
        'Teks prefix bebas pilihanmu (maksimal 10 karakter)',
        'Warna prefix satu warna atau gradasi kode hex',
        'Seluruh fasilitas setara Rank Apex (Kit Apex, /anvil, /fly)'
      ]
    },
    {
      id: 'vortex',
      code: 'TIER 05 // VETERAN',
      name: 'Vortex',
      tagline: 'Penting untuk pemain aktif PvP berkat fitur perbaikan durabilitas instan (/repair).',
      permPrice: 120000,
      monthPrice: 40000,
      homes: 40,
      orders: 10,
      shards: 16,
      cashMillions: 65,
      cashLabel: '65 Juta',
      mult: 1.3,
      perks: [
        'Seluruh hak akses Rank Apex (/anvil, /fly)',
        'Kit Tempur Vortex',
        'Pulihkan durabilitas item di tangan (/repair)',
        'Pengaturan warna nama panggilan (/nickcolor)'
      ]
    },
    {
      id: 'zenith',
      code: 'TIER 06 // SPESIALIS TAMBANG',
      name: 'Zenith',
      tagline: 'Membuka beliung Drill 3x3 dan perbaikan seluruh isi inventaris sekaligus (/repair all).',
      permPrice: 200000,
      monthPrice: 65000,
      homes: 50,
      orders: 13,
      shards: 20,
      cashMillions: 150,
      cashLabel: '150 Juta',
      mult: 1.35,
      perks: [
        'Kit Zenith beserta Alat Tambang Drill 3x3',
        'Perbaiki seluruh armor & tas sekaligus (/repair all)',
        'Akses crafting virtual (/craft) & ubah nama senjata (/itemname)',
        'Seluruh fasilitas Rank Vortex ke bawah'
      ]
    },
    {
      id: 'eclipse',
      code: 'TIER 07 // EKONOMI LANJUT',
      name: 'Eclipse',
      tagline: 'Dilengkapi Kapak Auto-Sell, Drill 3x3, serta pengatur kecepatan terbang (/flyspeed).',
      permPrice: 350000,
      monthPrice: 115000,
      homes: 60,
      orders: 16,
      shards: 24,
      cashMillions: 400,
      cashLabel: '400 Juta',
      mult: 1.4,
      perks: [
        'Kit Eclipse, Drill 3x3, & Kapak Auto-Sell',
        'Pengatur kecepatan terbang (/flyspeed)',
        'Pengali harga jual server 1.4x & modal 400 Juta',
        'Seluruh fasilitas Rank Zenith ke bawah'
      ]
    },
    {
      id: 'infinity',
      code: 'TIER 08 // PUNCAK SERVER',
      name: 'Infinity',
      tagline: 'Batas fasilitas tertinggi di LunexSMP dengan pengali jual maksimal 1.5x dan saldo 1 Miliar.',
      permPrice: 500000,
      monthPrice: 165000,
      homes: 70,
      orders: 20,
      shards: 28,
      cashMillions: 1000,
      cashLabel: '1 Miliar',
      mult: 1.5,
      perks: [
        'Kit Infinity lengkap dengan Drill 3x3 & Kapak Auto-Sell',
        'Multiplier jual tertinggi di seluruh server (1.5x)',
        'Antrean prioritas penanganan tiket oleh staf',
        'Seluruh fasilitas Rank Eclipse ke bawah'
      ]
    }
  ];

  const byId = Object.fromEntries(ranks.map((r) => [r.id, r]));
  let billingMode = 'permanent';
  let selectedId = 'nova';

  const billPermBtn = document.getElementById('btn-bill-perm');
  const billMonthBtn = document.getElementById('btn-bill-month');
  const viewInspectorBtn = document.getElementById('btn-view-inspector');
  const viewTableBtn = document.getElementById('btn-view-table');
  const inspectorView = document.getElementById('rank-inspector-view');
  const tableView = document.getElementById('rank-table-view');

  const railButtons = Array.from(document.querySelectorAll('.tier-rail-btn'));
  const railPrices = Array.from(document.querySelectorAll('.tier-price'));
  const jumpButtons = Array.from(document.querySelectorAll('.js-jump-rank'));

  const dossierPanel = document.getElementById('rank-dossier-panel');
  const codeEl = document.getElementById('dossier-tier-code');
  const nameEl = document.getElementById('dossier-rank-name');
  const taglineEl = document.getElementById('dossier-tagline');
  const priceMainEl = document.getElementById('dossier-price-main');
  const priceAltEl = document.getElementById('dossier-price-alt');

  const statHomes = document.getElementById('stat-homes');
  const statOrders = document.getElementById('stat-orders');
  const statShards = document.getElementById('stat-shards');
  const statCash = document.getElementById('stat-cash');
  const statMult = document.getElementById('stat-mult');

  const deltaHomes = document.getElementById('delta-homes');
  const deltaOrders = document.getElementById('delta-orders');
  const deltaShards = document.getElementById('delta-shards');
  const deltaCash = document.getElementById('delta-cash');
  const deltaMult = document.getElementById('delta-mult');

  const perksListEl = document.getElementById('dossier-perks-list');
  const compareSelect = document.getElementById('compare-rank-select');
  const compareSummary = document.getElementById('compare-summary');
  const copyTicketBtn = document.getElementById('btn-copy-ticket');

  if (!railButtons.length || !dossierPanel) return;

  function formatRupiah(amount) {
    return `Rp ${amount.toLocaleString('id-ID')}`;
  }

  function formatSigned(diff, suffix = '') {
    if (diff === 0) return `Sama${suffix}`;
    const sign = diff > 0 ? '+' : '';
    return `${sign}${diff}${suffix}`;
  }

  function updateCompareOptionLabels() {
    if (!compareSelect) return;
    Array.from(compareSelect.options).forEach((opt, index) => {
      if (opt.value === 'none') return;
      const r = byId[opt.value];
      if (!r) return;
      const num = String(index).padStart(2, '0');
      const price = billingMode === 'permanent' ? formatRupiah(r.permPrice) : `${formatRupiah(r.monthPrice)}/bln`;
      opt.textContent = `${num}. ${r.name} (${price})`;
    });
  }

  function renderDossier() {
    const active = byId[selectedId];
    if (!active) return;

    if (codeEl) codeEl.textContent = active.code;
    if (nameEl) nameEl.textContent = active.name;
    if (taglineEl) taglineEl.textContent = active.tagline;

    if (billingMode === 'permanent') {
      if (priceMainEl) priceMainEl.textContent = formatRupiah(active.permPrice);
      if (priceAltEl) priceAltEl.textContent = `Sekali bayar (opsi 30 hari: ${formatRupiah(active.monthPrice)})`;
    } else {
      if (priceMainEl) priceMainEl.textContent = `${formatRupiah(active.monthPrice)} / 30hr`;
      if (priceAltEl) priceAltEl.textContent = `Langganan 30 hari (opsi permanen: ${formatRupiah(active.permPrice)})`;
    }

    if (statHomes) statHomes.textContent = `${active.homes} Titik`;
    if (statOrders) statOrders.textContent = `${active.orders} Order`;
    if (statShards) statShards.textContent = `+${active.shards} Shard`;
    if (statCash) statCash.textContent = active.cashLabel;
    if (statMult) statMult.textContent = `${active.mult}x`;

    if (perksListEl) {
      perksListEl.innerHTML = '';
      active.perks.forEach((perkText) => {
        const li = document.createElement('li');
        li.textContent = perkText;
        perksListEl.appendChild(li);
      });
    }

    const compareId = compareSelect ? compareSelect.value : 'none';
    const other = compareId !== 'none' && compareId !== active.id ? byId[compareId] : null;

    if (!other) {
      [deltaHomes, deltaOrders, deltaShards, deltaCash, deltaMult].forEach((el) => {
        if (el) el.textContent = '';
      });
      if (compareSummary) {
        compareSummary.textContent = compareId === active.id
          ? 'Kamu sedang memilih rank yang sama pada pembanding. Pilih tier berbeda untuk melihat selisihnya.'
          : 'Pilih salah satu tier di atas untuk melihat perbandingan angka dan selisih tarif.';
      }
    } else {
      const shortOther = other.name.split(' ')[0];
      if (deltaHomes) deltaHomes.textContent = `${formatSigned(active.homes - other.homes)} vs ${shortOther}`;
      if (deltaOrders) deltaOrders.textContent = `${formatSigned(active.orders - other.orders)} vs ${shortOther}`;
      if (deltaShards) deltaShards.textContent = `${formatSigned(active.shards - other.shards)} vs ${shortOther}`;
      if (deltaCash) deltaCash.textContent = `${formatSigned(active.cashMillions - other.cashMillions, 'M')} vs ${shortOther}`;
      const multDiff = Number((active.mult - other.mult).toFixed(2));
      if (deltaMult) deltaMult.textContent = `${formatSigned(multDiff, 'x')} vs ${shortOther}`;

      const activeCost = billingMode === 'permanent' ? active.permPrice : active.monthPrice;
      const otherCost = billingMode === 'permanent' ? other.permPrice : other.monthPrice;
      const costDiff = activeCost - otherCost;
      const costPhrase = costDiff === 0
        ? 'tarif sama persis'
        : costDiff > 0
          ? `selisih +${formatRupiah(costDiff)} lebih tinggi`
          : `hemat ${formatRupiah(Math.abs(costDiff))}`;

      if (compareSummary) {
        compareSummary.textContent = `Dibanding ${other.name}: ${costPhrase} untuk masa aktif ${billingMode === 'permanent' ? 'Permanen' : '30 Hari'}.`;
      }
    }
  }

  function selectRank(rankId, focusTab) {
    if (!byId[rankId]) return;
    selectedId = rankId;

    railButtons.forEach((btn) => {
      const match = btn.getAttribute('data-rank-id') === rankId;
      btn.setAttribute('aria-selected', match ? 'true' : 'false');
      btn.tabIndex = match ? 0 : -1;
      if (match) {
        dossierPanel.setAttribute('aria-labelledby', btn.id);
        if (focusTab) btn.focus();
      }
    });

    renderDossier();
  }

  function setBilling(mode) {
    billingMode = mode;
    const isPerm = mode === 'permanent';
    if (billPermBtn) {
      billPermBtn.classList.toggle('is-active', isPerm);
      billPermBtn.setAttribute('aria-pressed', isPerm ? 'true' : 'false');
    }
    if (billMonthBtn) {
      billMonthBtn.classList.toggle('is-active', !isPerm);
      billMonthBtn.setAttribute('aria-pressed', !isPerm ? 'true' : 'false');
    }

    railPrices.forEach((el) => {
      const text = el.getAttribute(isPerm ? 'data-perm' : 'data-month');
      if (text) el.textContent = text;
    });

    updateCompareOptionLabels();
    renderDossier();
  }

  function setView(view) {
    const isInspector = view === 'inspector';
    if (viewInspectorBtn) {
      viewInspectorBtn.classList.toggle('is-active', isInspector);
      viewInspectorBtn.setAttribute('aria-pressed', isInspector ? 'true' : 'false');
    }
    if (viewTableBtn) {
      viewTableBtn.classList.toggle('is-active', !isInspector);
      viewTableBtn.setAttribute('aria-pressed', !isInspector ? 'true' : 'false');
    }
    if (inspectorView) inspectorView.hidden = !isInspector;
    if (tableView) tableView.hidden = isInspector;
  }

  railButtons.forEach((btn, idx) => {
    btn.tabIndex = idx === 0 ? 0 : -1;
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-rank-id');
      if (id) selectRank(id, false);
    });
    btn.addEventListener('keydown', (event) => {
      let nextIdx = null;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        nextIdx = (idx + 1) % railButtons.length;
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        nextIdx = (idx - 1 + railButtons.length) % railButtons.length;
      }
      if (nextIdx !== null) {
        event.preventDefault();
        const nextId = railButtons[nextIdx].getAttribute('data-rank-id');
        if (nextId) selectRank(nextId, true);
      }
    });
  });

  if (billPermBtn) billPermBtn.addEventListener('click', () => setBilling('permanent'));
  if (billMonthBtn) billMonthBtn.addEventListener('click', () => setBilling('monthly'));
  if (viewInspectorBtn) viewInspectorBtn.addEventListener('click', () => setView('inspector'));
  if (viewTableBtn) viewTableBtn.addEventListener('click', () => setView('table'));

  if (compareSelect) {
    compareSelect.addEventListener('change', renderDossier);
  }

  jumpButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetRank = btn.getAttribute('data-rank-target');
      if (!targetRank) return;
      setView('inspector');
      selectRank(targetRank, true);
    });
  });

  if (copyTicketBtn) {
    copyTicketBtn.addEventListener('click', () => {
      const active = byId[selectedId];
      if (!active) return;
      const periodLabel = billingMode === 'permanent'
        ? `Permanen - ${formatRupiah(active.permPrice)}`
        : `Bulanan 30 Hari - ${formatRupiah(active.monthPrice)}`;
      const template = `Halo Admin LunexSMP, saya ingin membeli Rank ${active.name} (${periodLabel}). Nickname Minecraft: `;

      copyTextToClipboard(template)
        .then(() => {
          copyTicketBtn.textContent = 'Format Tiket Tersalin';
          copyTicketBtn.disabled = true;
          showToast(`Format pesanan Rank ${active.name} disalin. Tempel di tiket Discord.`);
          setTimeout(() => {
            copyTicketBtn.textContent = 'Salin Format Pesan Tiket';
            copyTicketBtn.disabled = false;
          }, 1800);
        })
        .catch(() => {
          showToast(template);
        });
    });
  }

  updateCompareOptionLabels();
  renderDossier();
}

function initRulesAccordion() {
  const triggers = Array.from(document.querySelectorAll('.rule-trigger'));

  function setExpanded(trigger, expanded) {
    const panelId = trigger.getAttribute('aria-controls');
    const panel = panelId ? document.getElementById(panelId) : null;
    const marker = trigger.querySelector('.rule-marker');
    trigger.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    if (panel) panel.hidden = !expanded;
    if (marker) marker.textContent = expanded ? '-' : '+';
  }

  triggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
      setExpanded(trigger, !isExpanded);
    });

    trigger.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && trigger.getAttribute('aria-expanded') === 'true') {
        setExpanded(trigger, false);
      }
    });
  });
}

function initJoinTabs() {
  const tabs = Array.from(document.querySelectorAll('.join-tab-btn'));
  const panels = Array.from(document.querySelectorAll('.join-panel'));

  if (!tabs.length) return;

  function activateTab(index, focusTab) {
    tabs.forEach((tab, idx) => {
      const active = idx === index;
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.tabIndex = active ? 0 : -1;
    });
    panels.forEach((panel, idx) => {
      panel.hidden = idx !== index;
    });
    if (focusTab) tabs[index].focus();
  }

  tabs.forEach((tab, idx) => {
    tab.tabIndex = idx === 0 ? 0 : -1;
    tab.addEventListener('click', () => activateTab(idx, false));
    tab.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        activateTab((idx + 1) % tabs.length, true);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        activateTab((idx - 1 + tabs.length) % tabs.length, true);
      }
    });
  });
}

function initMobileNav() {
  const toggleBtn = document.getElementById('menu-toggle');
  const nav = document.getElementById('primary-nav');
  if (!toggleBtn || !nav) return;

  function closeNav() {
    toggleBtn.setAttribute('aria-expanded', 'false');
    nav.classList.remove('is-open');
  }

  toggleBtn.addEventListener('click', () => {
    const open = toggleBtn.getAttribute('aria-expanded') === 'true';
    if (open) {
      closeNav();
    } else {
      toggleBtn.setAttribute('aria-expanded', 'true');
      nav.classList.add('is-open');
    }
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeNav);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      closeNav();
      toggleBtn.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (nav.classList.contains('is-open') && !nav.contains(event.target) && !toggleBtn.contains(event.target)) {
      closeNav();
    }
  });
}
