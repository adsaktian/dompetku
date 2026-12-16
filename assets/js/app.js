// ============================================================
// DOMPETKU — Main Application Logic
// ============================================================

const app = (() => {
  // ---- Application State ----
  const state = {
    transactions:        [],
    categories:          [],
    settings:            {},
    budgets:             {},
    pendingReceipts:     [],
    pinnedCategories:    null,
    hideBalance:         false,
    convertingPendingId: null,
    currentScreen:       'beranda',
    selectedMonth:       UI.currentMonth(),
    editingTxnId:        null,
    catType:             'pengeluaran',
    selectedCat:         null,
    showAllCats:         false,
    catModalType:        'pengeluaran',
    isOnline:            navigator.onLine,
    jatahTimeframe:      'hari', // 'hari' | 'minggu' | 'bulan'
    budgetModalBasis:    'bulan',
    theme:               'light',
  };

  // ============================================================
  // THEME (LIGHT / DARK MODE)
  // ============================================================

  const applyTheme = (theme) => {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', state.theme === 'dark' ? '#0A0B0E' : '#F7F8FA');

    const moonIcon = document.querySelector('#btn-theme-toggle .icon-moon');
    const sunIcon  = document.querySelector('#btn-theme-toggle .icon-sun');
    if (moonIcon && sunIcon) {
      moonIcon.classList.toggle('hidden', state.theme === 'dark');
      sunIcon.classList.toggle('hidden', state.theme !== 'dark');
    }

    const settingBtn = document.getElementById('btn-setting-theme-toggle');
    if (settingBtn) {
      settingBtn.textContent = state.theme === 'dark' ? 'Aktif' : 'Nonaktif';
    }
  };

  const toggleTheme = () => {
    const next = state.theme === 'dark' ? 'light' : 'dark';
    Storage.setTheme(next);
    applyTheme(next);
  };

  // ============================================================
  // CUSTOM HOMESCREEN LOGO
  // ============================================================

  let _manifestBlobUrl = null;

  const applyCustomLogo = (dataUrl) => {
    const iconSrc = dataUrl || 'assets/icons/icon-192.png';

    // Update iOS apple-touch-icon
    const appleIcon = document.querySelector('link[rel="apple-touch-icon"]');
    if (appleIcon) appleIcon.setAttribute('href', iconSrc);

    // Update preview in Pengaturan
    const previewImg = document.getElementById('homescreen-logo-preview');
    if (previewImg) previewImg.src = iconSrc;

    // Show/hide Reset button
    document.getElementById('btn-reset-logo')?.classList.toggle('hidden', !dataUrl);

    // Update manifest dynamically for PWA install
    const manifestLink = document.querySelector('link[rel="manifest"]');
    if (manifestLink) {
      if (_manifestBlobUrl) {
        URL.revokeObjectURL(_manifestBlobUrl);
        _manifestBlobUrl = null;
      }
      if (dataUrl) {
        const dynamicManifest = {
          name: 'Dompetku',
          short_name: 'Dompetku',
          description: 'Tahu berapa yang aman kamu pakai hari ini',
          start_url: window.location.origin + window.location.pathname,
          scope: './',
          display: 'standalone',
          background_color: state.theme === 'dark' ? '#0A0B0E' : '#F7F8FA',
          theme_color: state.theme === 'dark' ? '#0A0B0E' : '#F7F8FA',
          orientation: 'portrait',
          lang: 'id',
          icons: [
            { src: dataUrl, sizes: '192x192', type: 'image/png' },
            { src: dataUrl, sizes: '512x512', type: 'image/png' }
          ]
        };
        const blob = new Blob([JSON.stringify(dynamicManifest)], { type: 'application/manifest+json' });
        _manifestBlobUrl = URL.createObjectURL(blob);
        manifestLink.setAttribute('href', _manifestBlobUrl);
      } else {
        manifestLink.setAttribute('href', 'manifest.json');
      }
    }
  };

  const generatePresetLogo = (bgColor, fgColor) => {
    const size = 180;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = fgColor;
    ctx.font = '800 96px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('D', size / 2, size / 2 + 4);

    const dataUrl = canvas.toDataURL('image/png');
    Storage.setCustomIcon(dataUrl);
    applyCustomLogo(dataUrl);
    UI.toast('Logo diperbarui. Add to Home Screen ulang di Safari untuk menerapkan');
  };

  const handleLogoUpload = (file) => {
    if (!file) return;
    const img = new Image();
    const objUrl = URL.createObjectURL(file);
    img.onload = () => {
      const size = 180;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      // Center-crop square
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

      URL.revokeObjectURL(objUrl);
      const dataUrl = canvas.toDataURL('image/png');
      Storage.setCustomIcon(dataUrl);
      applyCustomLogo(dataUrl);
      UI.toast('Logo diperbarui. Add to Home Screen ulang di Safari untuk menerapkan');
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      UI.toast('Gagal membaca gambar logo');
    };
    img.src = objUrl;
  };

  const resetCustomLogo = () => {
    Storage.setCustomIcon(null);
    applyCustomLogo(null);
    UI.toast('Logo dikembalikan ke default');
  };

  // ============================================================
  // BOOTSTRAP
  // ============================================================

  const init = () => {
    applyTheme(Storage.getTheme());
    applyCustomLogo(Storage.getCustomIcon());

    // 1. Check for Couple Pairing Link (#pair=...)
    const hash = window.location.hash || '';
    if (hash.startsWith('#pair=')) {
      try {
        const raw = decodeURIComponent(escape(atob(hash.replace('#pair=', ''))));
        const payload = JSON.parse(raw);
        if (payload.gasUrl) {
          Storage.setConfig({ gasUrl: payload.gasUrl, token: payload.token || '' });
          history.replaceState({}, '', window.location.pathname);
          setTimeout(() => {
            UI.toast('Terhubung dengan pasangan! Data kini tersinkron bersama', 4000);
          }, 600);
        }
      } catch (err) {
        console.warn('Pairing link error:', err);
      }
    }

    const config = Storage.getConfig();

    if (!config.gasUrl) {
      showSetup();
      return;
    }

    API.init(config.gasUrl, config.token);

    // Load cached data first (instant render)
    state.transactions     = Storage.getTransactions();
    state.categories       = Storage.getCategories();
    state.settings         = Storage.getSettings();
    state.budgets          = Storage.getBudgets() || {};
    state.pendingReceipts  = Storage.getPendingReceipts() || [];
    state.pinnedCategories = Storage.getPinnedCategories();
    state.hideBalance      = Storage.getHideBalance();

    // Restore budgets from settings if present
    if (state.settings.category_budgets) {
      try {
        const parsed = typeof state.settings.category_budgets === 'string'
          ? JSON.parse(state.settings.category_budgets)
          : state.settings.category_budgets;
        state.budgets = { ...state.budgets, ...parsed };
      } catch (e) {}
    }

    showApp();
    bindEvents();
    renderAll();

    // 2. Check for Web Share Target incoming receipt photo
    if (window.location.search.includes('received=receipt')) {
      if ('caches' in window) {
        caches.open('dompetku-shared-photos').then(async (cache) => {
          const res = await cache.match('/_shared_receipt');
          if (res) {
            const blob = await res.blob();
            await cache.delete('/_shared_receipt');
            handlePhotoUpload(blob);
          }
        });
      }
      history.replaceState({}, '', window.location.pathname);
    }

    // Then sync from server in background
    syncData(true);

    // Network listeners
    window.addEventListener('online',  () => { state.isOnline = true;  updateOfflineBanner(); syncData(); });
    window.addEventListener('offline', () => { state.isOnline = false; updateOfflineBanner(); });
    updateOfflineBanner();
  };

  // ============================================================
  // SHOW / HIDE SCREENS
  // ============================================================

  const showSetup = () => {
    document.getElementById('screen-setup').classList.remove('hidden');
    document.getElementById('app').classList.add('hidden');
  };

  const showApp = () => {
    document.getElementById('screen-setup').classList.add('hidden');
    const appEl = document.getElementById('app');
    appEl.classList.remove('hidden');
    appEl.style.display = 'flex';
  };

  // ============================================================
  // NAVIGATION
  // ============================================================

  const goTo = (screen) => {
    const target = screen === 'riwayat' ? 'ringkasan' : screen;
    document.querySelectorAll('.screen').forEach((s) => s.classList.add('hidden'));
    document.getElementById('screen-' + target)?.classList.remove('hidden');

    document.querySelectorAll('#bottom-nav .nav-item').forEach((n) => n.classList.remove('active'));
    document.querySelector(`#bottom-nav .nav-item[data-screen="${target}"]`)?.classList.add('active');

    state.currentScreen = target;
    renderScreen(target);
  };

  const renderAll = () => {
    renderBeranda();
  };

  const renderScreen = (screen) => {
    switch (screen) {
      case 'beranda':     renderBeranda();     break;
      case 'ringkasan':   renderRingkasan();   break;
      case 'pengaturan':  renderPengaturan();  break;
    }
  };

  // ============================================================
  // BERANDA
  // ============================================================

  const renderBeranda = () => {
    updateGreeting();
    renderHeaderBalance();
    renderPendingInbox();
    renderJatah();
    renderSaldoStrip();
    renderCategoryBudgets();
  };

  const renderHeaderBalance = () => {
    const inc = state.transactions
      .filter((t) => t.jenis === 'pemasukan')
      .reduce((s, t) => s + (parseFloat(t.nominal) || 0), 0);
    const exp = state.transactions
      .filter((t) => t.jenis === 'pengeluaran')
      .reduce((s, t) => s + (parseFloat(t.nominal) || 0), 0);
    const totalBalance = inc - exp;

    const valEl = document.getElementById('header-total-balance');
    const iconEl = document.getElementById('peek-icon');
    if (!valEl) return;

    if (state.hideBalance) {
      valEl.textContent = 'Rp ••••••••';
      if (iconEl) iconEl.textContent = 'Tampilkan';
    } else {
      valEl.textContent = UI.formatRupiah(totalBalance);
      if (iconEl) iconEl.textContent = 'Sembunyikan';
    }
  };

  const toggleBalancePeek = () => {
    state.hideBalance = !state.hideBalance;
    Storage.setHideBalance(state.hideBalance);
    renderHeaderBalance();
  };

  const updateGreeting = () => {
    const nama = state.settings.nama_pengguna || '';
    document.getElementById('greeting-name').textContent = nama ? `Halo, ${nama}` : 'Halo';
    const now = new Date();
    document.getElementById('current-month-label').textContent =
      now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  };

  const getDaysInCurrentMonth = () => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  };

  const getWeekRange = () => {
    const now = new Date();
    const day = now.getDay();
    const diffToMon = (day + 6) % 7; // Monday is day 0
    const monday = new Date(now);
    monday.setDate(now.getDate() - diffToMon);
    monday.setHours(0, 0, 0, 0);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);

    const toStr = (d) => [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0')
    ].join('-');

    return {
      startStr: toStr(monday),
      endStr:   toStr(sunday)
    };
  };

  const setTimeframe = (tf) => {
    state.jatahTimeframe = tf;
    document.querySelectorAll('#timeframe-toggle .timeframe-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.timeframe === tf);
    });
    renderJatah();
    renderCategoryBudgets();
  };

  const renderJatah = () => {
    const tanggalGaji = parseInt(state.settings.tanggal_gaji) || 25;
    const now         = new Date();
    const todayDate   = now.getDate();

    // Calculate days until next payday
    let daysLeft;
    if (todayDate < tanggalGaji) {
      daysLeft = tanggalGaji - todayDate;
    } else if (todayDate === tanggalGaji) {
      daysLeft = 0;
    } else {
      const nextGaji = new Date(now.getFullYear(), now.getMonth() + 1, tanggalGaji);
      daysLeft = Math.ceil((nextGaji - now) / 86_400_000);
    }

    // Cycle start date
    let cycleStart;
    if (todayDate >= tanggalGaji) {
      cycleStart = new Date(now.getFullYear(), now.getMonth(), tanggalGaji);
    } else {
      cycleStart = new Date(now.getFullYear(), now.getMonth() - 1, tanggalGaji);
    }
    const cycleStartStr = cycleStart.toISOString().split('T')[0];

    // Transactions since cycle start
    const cycleTxns  = state.transactions.filter((t) => t.tanggal >= cycleStartStr);
    const totalIn    = cycleTxns.filter((t) => t.jenis === 'pemasukan')
                                .reduce((s, t) => s + (parseFloat(t.nominal) || 0), 0);
    const totalOut   = cycleTxns.filter((t) => t.jenis === 'pengeluaran')
                                .reduce((s, t) => s + (parseFloat(t.nominal) || 0), 0);
    const sisa       = totalIn - totalOut;
    const dailySafe  = sisa / Math.max(daysLeft, 1);

    const tf = state.jatahTimeframe;
    const labelEl  = document.getElementById('jatah-main-label');
    const amountEl = document.getElementById('jatah-amount');
    const metaEl   = document.getElementById('jatah-meta');

    let displayAmount = 0;

    if (tf === 'hari') {
      labelEl.textContent  = 'Jatah Hari Ini';
      displayAmount        = dailySafe;
      metaEl.textContent   = daysLeft === 0
        ? 'Hari ini gajian'
        : `${daysLeft} hari lagi menuju tanggal ${tanggalGaji}`;
    } else if (tf === 'minggu') {
      labelEl.textContent  = 'Jatah Minggu Ini';
      displayAmount        = dailySafe * Math.min(daysLeft || 7, 7);
      metaEl.textContent   = `Estimasi 7 hari · ${daysLeft} hari lagi ke gajian`;
    } else { // bulan
      labelEl.textContent  = 'Jatah Bulan Ini';
      displayAmount        = sisa;
      metaEl.textContent   = `Sisa dana aman siklus gajian ini`;
    }

    amountEl.textContent = UI.formatRupiah(displayAmount);
    amountEl.className   = 'jatah-amount ' +
      (daysLeft === 0 ? 'neutral' : displayAmount >= 0 ? 'positive' : 'negative');
    labelEl.className    = 'orivo-pill ' +
      (daysLeft === 0 ? 'indigo' : displayAmount >= 0 ? 'green' : 'red');

    // Progress bar: how far through current pay cycle
    const cycleDaysPassed = Math.floor((now - cycleStart) / 86_400_000);
    const cycleTotalDays  = cycleDaysPassed + daysLeft;
    const pct = cycleTotalDays > 0 ? (cycleDaysPassed / cycleTotalDays) * 100 : 0;
    document.getElementById('jatah-progress').style.width = Math.min(pct, 100).toFixed(1) + '%';
  };

  const renderCategoryBudgets = () => {
    const listEl = document.getElementById('cat-budget-list');
    const titleEl = document.getElementById('cat-budget-title');
    const tf = state.jatahTimeframe;

    const tfTitles = { hari: 'Jatah Tiap Kategori (Hari)', minggu: 'Jatah Tiap Kategori (Minggu)', bulan: 'Jatah Tiap Kategori (Bulan)' };
    if (titleEl) titleEl.textContent = tfTitles[tf] || 'Jatah Tiap Kategori';

    let expenseCats = state.categories.filter((c) => c.jenis === 'pengeluaran');
    if (!listEl) return;

    // Filter by pinned categories if customized by user
    if (Array.isArray(state.pinnedCategories) && state.pinnedCategories.length > 0) {
      expenseCats = expenseCats.filter((c) => state.pinnedCategories.includes(c.nama));
    }

    listEl.innerHTML = '';
    if (expenseCats.length === 0) {
      listEl.innerHTML = '<div class="text-sm text-muted" style="padding:12px 0;">Tidak ada kategori yang dipilih untuk tampil. Tap "⚙️ Atur Jatah" untuk mengatur kategori Beranda.</div>';
      return;
    }

    const daysInMonth = getDaysInCurrentMonth();
    const todayStr    = UI.today();
    const weekRange   = getWeekRange();
    const currentMo   = UI.currentMonth();

    expenseCats.forEach((cat) => {
      const budgetConf = state.budgets[cat.nama];
      let target = 0;
      let hasBudget = false;

      if (budgetConf) {
        hasBudget = true;
        const monthly = budgetConf.monthly || (budgetConf.rawAmount && budgetConf.basis === 'bulan' ? budgetConf.rawAmount : 0);
        if (tf === 'hari') {
          target = budgetConf.daily || (monthly / daysInMonth);
        } else if (tf === 'minggu') {
          target = budgetConf.weekly || ((monthly / daysInMonth) * 7);
        } else {
          target = monthly;
        }
      }

      // Calculate spent for category in current timeframe
      let spent = 0;
      if (tf === 'hari') {
        spent = state.transactions
          .filter((t) => t.jenis === 'pengeluaran' && t.kategori === cat.nama && t.tanggal === todayStr)
          .reduce((sum, t) => sum + (parseFloat(t.nominal) || 0), 0);
      } else if (tf === 'minggu') {
        spent = state.transactions
          .filter((t) => t.jenis === 'pengeluaran' && t.kategori === cat.nama && t.tanggal >= weekRange.startStr && t.tanggal <= weekRange.endStr)
          .reduce((sum, t) => sum + (parseFloat(t.nominal) || 0), 0);
      } else { // bulan
        spent = state.transactions
          .filter((t) => t.jenis === 'pengeluaran' && t.kategori === cat.nama && t.tanggal?.startsWith(currentMo))
          .reduce((sum, t) => sum + (parseFloat(t.nominal) || 0), 0);
      }

      const card = document.createElement('div');
      card.className = 'cat-budget-card';

      let statHtml = '';
      let trackHtml = '';

      if (hasBudget && target > 0) {
        const remaining = target - spent;
        const pct = (spent / target) * 100;
        let colorClass = 'safe';
        if (pct >= 100) colorClass = 'danger';
        else if (pct >= 75) colorClass = 'warn';

        const remainingText = remaining >= 0
          ? `Sisa: ${UI.formatRupiah(remaining)}`
          : `Lebih ${UI.formatRupiah(Math.abs(remaining))}`;

        statHtml = `<div class="cat-budget-stat ${colorClass}">${remainingText}</div>`;
        trackHtml = `
          <div class="cat-budget-track">
            <div class="cat-budget-fill ${colorClass}" style="width:${Math.min(pct, 100).toFixed(1)}%"></div>
          </div>
        `;
      } else {
        statHtml = `<div class="cat-budget-stat unset">+ Atur Jatah</div>`;
        trackHtml = `
          <div class="cat-budget-track">
            <div class="cat-budget-fill" style="width:0%"></div>
          </div>
        `;
      }

      const targetText = hasBudget ? `Jatah: ${UI.formatRupiah(target)}` : 'Belum dibatasi';

      card.innerHTML = `
        <div class="cat-budget-header">
          <div class="cat-budget-title">
            <span>${UI.esc(cat.nama)}</span>
          </div>
          ${statHtml}
        </div>
        <div class="cat-budget-details">
          <span>Terpakai: ${UI.formatRupiah(spent)}</span>
          <span>${targetText}</span>
        </div>
        ${trackHtml}
      `;

      card.addEventListener('click', () => openBudgetModal(cat.nama));
      listEl.appendChild(card);
    });
  };

  const renderSaldoStrip = () => {
    const month    = UI.currentMonth();
    const monthTxn = state.transactions.filter((t) => t.tanggal?.startsWith(month));

    const inc  = monthTxn.filter((t) => t.jenis === 'pemasukan')
                         .reduce((s, t) => s + (parseFloat(t.nominal) || 0), 0);
    const exp  = monthTxn.filter((t) => t.jenis === 'pengeluaran')
                         .reduce((s, t) => s + (parseFloat(t.nominal) || 0), 0);
    const sisa = inc - exp;

    document.getElementById('total-income').textContent  = UI.formatRupiah(inc, true);
    document.getElementById('total-expense').textContent = UI.formatRupiah(exp, true);
    const sisaEl = document.getElementById('total-sisa');
    sisaEl.textContent = UI.formatRupiah(Math.abs(sisa), true);
    sisaEl.className   = 'saldo-value ' + (sisa >= 0 ? 'income' : 'expense');
  };

  const renderRecentTransactions = () => {
    const list   = document.getElementById('recent-list');
    const recent = state.transactions.slice(0, 5);

    list.innerHTML = '';
    if (recent.length === 0) {
      list.appendChild(UI.emptyState('📭', 'Belum ada transaksi', 'Tap + untuk mulai mencatat.'));
      return;
    }

    recent.forEach((txn) => list.appendChild(UI.txnItem(txn, state.categories, openDetail)));
  };

  // ============================================================
  // RIWAYAT
  // ============================================================

  const renderRiwayat = () => {
    const filterEl = document.getElementById('filter-month');
    UI.buildMonthOptions(state.transactions, filterEl, state.selectedMonth);
    filterEl.onchange = () => { state.selectedMonth = filterEl.value; renderRiwayatList(); };
    renderRiwayatList();
  };

  const renderRiwayatList = () => {
    const list      = document.getElementById('riwayat-list');
    const monthTxns = state.transactions.filter((t) => t.tanggal?.startsWith(state.selectedMonth));

    list.innerHTML = '';

    if (monthTxns.length === 0) {
      list.appendChild(UI.emptyState('📭', 'Tidak ada transaksi', 'di bulan ini.'));
      return;
    }

    const groups     = UI.groupByDate(monthTxns);
    const sortedDates = Object.keys(groups).sort().reverse();

    sortedDates.forEach((date) => {
      const sep = document.createElement('div');
      sep.className   = 'date-sep';
      sep.textContent = UI.formatDate(date, 'full');
      list.appendChild(sep);

      groups[date].forEach((txn) => {
        list.appendChild(UI.txnItem(txn, state.categories, openDetail));
      });
    });
  };

  // ============================================================
  // RINGKASAN
  // ============================================================

  const renderRingkasan = () => {
    const sumMonthEl = document.getElementById('summary-month');
    UI.buildMonthOptions(state.transactions, sumMonthEl, state.selectedMonth);
    sumMonthEl.onchange = () => { state.selectedMonth = sumMonthEl.value; renderSummaryData(); };
    renderSummaryData();
  };

  const renderSummaryData = () => {
    const monthTxns = state.transactions.filter((t) => t.tanggal?.startsWith(state.selectedMonth));
    const inc       = monthTxns.filter((t) => t.jenis === 'pemasukan')
                               .reduce((s, t) => s + (parseFloat(t.nominal) || 0), 0);
    const exp       = monthTxns.filter((t) => t.jenis === 'pengeluaran')
                               .reduce((s, t) => s + (parseFloat(t.nominal) || 0), 0);
    const net       = inc - exp;
    const [yr, mo]  = state.selectedMonth.split('-');
    const days      = new Date(+yr, +mo, 0).getDate();

    document.getElementById('sum-income').textContent  = UI.formatRupiah(inc);
    document.getElementById('sum-expense').textContent = UI.formatRupiah(exp);

    const netEl = document.getElementById('sum-net');
    netEl.textContent = (net >= 0 ? '+' : '−') + UI.formatRupiah(Math.abs(net));
    netEl.className   = 'bento-hero-val ' + (net >= 0 ? 'text-income' : 'text-expense');

    document.getElementById('sum-count').textContent = monthTxns.length + ' transaksi';
    document.getElementById('sum-avg').textContent   = UI.formatRupiah(exp / days);

    // Per-category breakdown
    const breakdown = document.getElementById('cat-breakdown');
    const expTxns   = monthTxns.filter((t) => t.jenis === 'pengeluaran');
    const catMap    = {};

    expTxns.forEach((t) => {
      const cat = state.categories.find((c) => c.nama === t.kategori) || { nama: t.kategori, emoji: '💸' };
      if (!catMap[cat.nama]) catMap[cat.nama] = { ...cat, total: 0 };
      catMap[cat.nama].total += parseFloat(t.nominal) || 0;
    });

    const sorted = Object.values(catMap).sort((a, b) => b.total - a.total);
    const maxVal = sorted[0]?.total || 1;

    breakdown.innerHTML = '';
    if (sorted.length === 0) {
      breakdown.appendChild(UI.emptyState('', 'Tidak ada pengeluaran bulan ini.'));
    } else {
      sorted.forEach((cat) => {
        const pct = ((cat.total / maxVal) * 100).toFixed(1);
        const div = document.createElement('div');
        div.className = 'breakdown-item';
        div.innerHTML = `
          <div class="breakdown-info">
            <div class="breakdown-name">${UI.esc(cat.nama)}</div>
            <div class="breakdown-track">
              <div class="breakdown-fill" style="width:${pct}%"></div>
            </div>
          </div>
          <div class="breakdown-amt text-expense">${UI.formatRupiah(cat.total, true)}</div>
        `;
        breakdown.appendChild(div);
      });
    }

    renderPendingInbox();
    renderRiwayatList();
  };

  // ============================================================
  // PENGATURAN
  // ============================================================

  const renderPengaturan = () => {
    document.getElementById('set-nama').value = state.settings.nama_pengguna || '';
    document.getElementById('set-gaji').value = state.settings.tanggal_gaji  || '25';

    const connEl = document.getElementById('conn-status');
    const isDemo = Storage.getConfig().gasUrl === 'demo';
    connEl.textContent = isDemo
      ? 'Mode Demo (Lokal)'
      : API.isConfigured()
        ? (state.isOnline ? 'Terhubung ke Google Sheets' : 'Offline')
        : 'Belum dikonfigurasi';

    const lastSync = Storage.getLastSync();
    const syncEl   = document.getElementById('last-sync-label');
    syncEl.textContent = lastSync
      ? new Date(lastSync).toLocaleString('id-ID', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })
      : 'Belum pernah';

    const settingBtn = document.getElementById('btn-setting-theme-toggle');
    if (settingBtn) {
      settingBtn.textContent = state.theme === 'dark' ? 'Aktif' : 'Nonaktif';
    }

    renderCustomCategories();
  };

  const renderCustomCategories = () => {
    const container  = document.getElementById('custom-cat-list');
    const customCats = state.categories.filter((c) => c.tipe === 'custom');

    container.innerHTML = '';
    if (customCats.length === 0) {
      container.innerHTML = '<div class="text-sm text-muted" style="padding:8px 0;">Belum ada kategori custom.</div>';
      return;
    }

    customCats.forEach((cat) => {
      const row = document.createElement('div');
      row.className = 'settings-row';
      row.innerHTML = `
        <span>${UI.esc(cat.nama)}
          <span class="text-muted" style="font-size:10px;">(${UI.esc(cat.jenis)})</span>
        </span>
        <button class="btn btn-sm"
          style="border-color:var(--accent-red);color:var(--accent-red);"
          data-catid="${UI.esc(cat.id)}">
          Hapus
        </button>
      `;
      row.querySelector('button').addEventListener('click', () => deleteCategory(cat.id));
      container.appendChild(row);
    });
  };

  // ============================================================
  // MODAL: TRANSAKSI
  // ============================================================

  const getCategoryFrequencyMap = () => {
    const counts = {};
    state.transactions.forEach((t) => {
      if (t.kategori) counts[t.kategori] = (counts[t.kategori] || 0) + 1;
    });
    return counts;
  };

  const openTxnModal = (txn = null) => {
    state.editingTxnId = txn?.id ?? null;
    state.selectedCat  = null;
    state.showAllCats  = false;

    document.getElementById('txn-amount').value = txn ? txn.nominal : '';
    document.getElementById('txn-note').value   = txn ? (txn.catatan || '') : '';
    document.getElementById('txn-date').value   = txn ? txn.tanggal : UI.today();
    document.getElementById('modal-txn-title').textContent = txn ? 'Edit Transaksi' : 'Catat Transaksi';

    // Show "Foto Struk / TF" option only when adding new transaction
    document.getElementById('txn-scan-option-wrap')?.classList.toggle('hidden', !!(txn && txn.id));

    const jenis = txn?.jenis || 'pengeluaran';
    state.catType = jenis;
    setActiveType(jenis);

    renderCatGrid(txn?.kategori ?? null);
    document.getElementById('btn-delete-txn').classList.toggle('hidden', !(txn && txn.id));

    UI.openModal('modal-transaksi');
    // Focus amount after transition
    setTimeout(() => document.getElementById('txn-amount').focus(), 350);
  };

  const setActiveType = (type) => {
    document.getElementById('btn-type-out').classList.toggle('active', type === 'pengeluaran');
    document.getElementById('btn-type-in' ).classList.toggle('active', type === 'pemasukan');
    state.catType = type;
    state.showAllCats = false;
    renderCatGrid(state.selectedCat?.nama ?? null);
  };

  const renderCatGrid = (selectedNama) => {
    const grid     = document.getElementById('cat-grid');
    const freqMap  = getCategoryFrequencyMap();
    const filtered = state.categories
      .filter((c) => c.jenis === state.catType)
      .slice()
      .sort((a, b) => (freqMap[b.nama] || 0) - (freqMap[a.nama] || 0));

    grid.innerHTML = '';
    UI.renderCatGrid(
      filtered,
      selectedNama,
      (cat) => { state.selectedCat = cat; },
      state.showAllCats,
      () => {
        state.showAllCats = true;
        renderCatGrid(state.selectedCat?.nama ?? selectedNama);
      }
    ).forEach((el) => grid.appendChild(el));

    // Restore selection from state
    if (selectedNama) {
      state.selectedCat = filtered.find((c) => c.nama === selectedNama) ?? null;
    }
  };

  const saveTxn = async () => {
    const amount = parseFloat(document.getElementById('txn-amount').value);
    const note   = document.getElementById('txn-note').value.trim();
    const date   = document.getElementById('txn-date').value || UI.today();

    if (!amount || amount <= 0) { UI.toast('⚠️ Masukkan nominal yang valid'); return; }
    if (!state.selectedCat)     { UI.toast('⚠️ Pilih kategori dulu');         return; }

    const txn = {
      jenis:    state.catType,
      nominal:  amount,
      kategori: state.selectedCat.nama,
      catatan:  note,
      tanggal:  date,
    };

    const btn = document.getElementById('btn-save-txn');
    btn.textContent = 'Menyimpan…'; btn.disabled = true;

    try {
      if (state.editingTxnId) {
        txn.id = state.editingTxnId;
        if (state.isOnline) {
          await API.updateTransaction(txn);
        } else {
          Storage.addToQueue({ type: 'updateTransaction', data: txn });
        }
        state.transactions = state.transactions.map((t) => t.id === txn.id ? { ...t, ...txn } : t);
        UI.toast('✓ Transaksi diperbarui');
      } else {
        if (state.isOnline) {
          const res = await API.addTransaction(txn);
          txn.id         = res.id;
          txn.dibuat_pada = res.dibuat_pada;
        } else {
          txn.id         = 'local_' + Date.now();
          txn.dibuat_pada = new Date().toISOString();
          Storage.addToQueue({ type: 'addTransaction', data: txn });
        }
        state.transactions.unshift(txn);
        UI.toast('✓ Transaksi tersimpan');
      }

      Storage.setTransactions(state.transactions);

      // If converted from pending receipt, remove it from Daftar Tunggu
      if (state.convertingPendingId) {
        state.pendingReceipts = state.pendingReceipts.filter((p) => p.id !== state.convertingPendingId);
        Storage.setPendingReceipts(state.pendingReceipts);
        state.convertingPendingId = null;
        renderPendingInbox();
      }

      UI.closeModal('modal-transaksi');
      renderAll();
      if (state.currentScreen !== 'beranda') renderScreen(state.currentScreen);

    } catch (err) {
      UI.toast('✗ Gagal menyimpan: ' + err.message);
    } finally {
      btn.textContent = 'Simpan'; btn.disabled = false;
    }
  };

  const deleteTxn = async () => {
    if (!state.editingTxnId) return;
    if (!confirm('Hapus transaksi ini?')) return;

    try {
      if (state.isOnline) {
        await API.deleteTransaction(state.editingTxnId);
      } else {
        Storage.addToQueue({ type: 'deleteTransaction', data: { id: state.editingTxnId } });
      }

      state.transactions = state.transactions.filter((t) => t.id !== state.editingTxnId);
      Storage.setTransactions(state.transactions);

      UI.closeModal('modal-transaksi');
      UI.closeModal('modal-detail');
      UI.toast('✓ Transaksi dihapus');
      renderAll();
      if (state.currentScreen !== 'beranda') renderScreen(state.currentScreen);
    } catch (err) {
      UI.toast('✗ Gagal menghapus');
    }
  };

  // ============================================================
  // MODAL: DETAIL TRANSAKSI
  // ============================================================

  const openDetail = (txn) => {
    const cat      = state.categories.find((c) => c.nama === txn.kategori) || { nama: txn.kategori };
    const isIncome = txn.jenis === 'pemasukan';

    document.getElementById('detail-body').innerHTML = `
      <div style="text-align:center;padding:16px 0 24px;">
        <div class="txn-amount ${isIncome ? 'income' : 'expense'}"
          style="font-size:1.8rem;">
          ${isIncome ? '+' : '−'}${UI.formatRupiah(txn.nominal)}
        </div>
        <div class="text-muted text-sm mt-1">${UI.esc(cat.nama)}</div>
      </div>
      <div class="stat-row"><span class="stat-label">Jenis</span><span>${isIncome ? 'Pemasukan' : 'Pengeluaran'}</span></div>
      <div class="stat-row"><span class="stat-label">Tanggal</span><span>${UI.formatDate(txn.tanggal, 'full')}</span></div>
      ${txn.catatan ? `<div class="stat-row"><span class="stat-label">Catatan</span><span>${UI.esc(txn.catatan)}</span></div>` : ''}
      <div class="stat-row"><span class="stat-label">ID</span><span class="text-muted text-sm">${UI.esc(txn.id)}</span></div>
      <div style="margin-top:20px;">
        <button class="btn btn-block" id="detail-edit-btn">Edit Transaksi</button>
      </div>
    `;

    document.getElementById('detail-edit-btn').addEventListener('click', () => {
      UI.closeModal('modal-detail');
      openTxnModal(txn);
    });

    UI.openModal('modal-detail');
  };

  // ============================================================
  // CATEGORIES
  // ============================================================

  const deleteCategory = async (id) => {
    if (!confirm('Hapus kategori ini?')) return;
    try {
      if (state.isOnline) await API.deleteCategory(id);
      else Storage.addToQueue({ type: 'deleteCategory', data: { id } });

      state.categories = state.categories.filter((c) => c.id !== id);
      Storage.setCategories(state.categories);
      renderCustomCategories();
      UI.toast('✓ Kategori dihapus');
    } catch {
      UI.toast('✗ Gagal menghapus kategori');
    }
  };

  const saveNewCategory = async () => {
    const emoji = document.getElementById('new-cat-emoji').value.trim() || '📌';
    const nama  = document.getElementById('new-cat-name').value.trim();
    const jenis = document.querySelector('#modal-kategori .type-btn.active')?.dataset.type || 'pengeluaran';

    if (!nama) { UI.toast('⚠️ Masukkan nama kategori'); return; }

    try {
      const cat = { emoji, nama, jenis, tipe: 'custom' };
      if (state.isOnline) {
        const res = await API.addCategory(cat);
        cat.id = res.id;
      } else {
        cat.id = 'cat_' + Date.now();
        Storage.addToQueue({ type: 'addCategory', data: cat });
      }

      state.categories.push(cat);
      Storage.setCategories(state.categories);

      UI.closeModal('modal-kategori');
      document.getElementById('new-cat-emoji').value = '';
      document.getElementById('new-cat-name').value  = '';
      renderCustomCategories();
      UI.toast('✓ Kategori ditambahkan');
    } catch {
      UI.toast('✗ Gagal menambahkan kategori');
    }
  };

  // ============================================================
  // CATEGORY BUDGETS / JATAH KATEGORI MODAL
  // ============================================================

  const setBudgetBasis = (basis) => {
    state.budgetModalBasis = basis;
    document.getElementById('btn-budget-basis-hari')?.classList.toggle('active', basis === 'hari');
    document.getElementById('btn-budget-basis-minggu')?.classList.toggle('active', basis === 'minggu');
    document.getElementById('btn-budget-basis-bulan')?.classList.toggle('active', basis === 'bulan');

    const labels = { hari: 'Nominal Jatah (Harian)', minggu: 'Nominal Jatah (Mingguan)', bulan: 'Nominal Jatah (Bulanan)' };
    const labelEl = document.getElementById('budget-nominal-label');
    if (labelEl) labelEl.textContent = labels[basis] || 'Nominal Jatah';

    updateBudgetConversionHint();
  };

  const updateBudgetConversionHint = () => {
    const amt = parseFloat(document.getElementById('budget-amount')?.value) || 0;
    const hintEl = document.getElementById('budget-conversion-hint');
    if (!hintEl) return;

    if (amt <= 0) {
      hintEl.textContent = '≈ Rp 0 / hari · Rp 0 / minggu · Rp 0 / bulan';
      return;
    }

    const daysInMonth = getDaysInCurrentMonth();
    const basis = state.budgetModalBasis;

    let daily = 0, weekly = 0, monthly = 0;
    if (basis === 'hari') {
      daily = amt;
      weekly = amt * 7;
      monthly = amt * daysInMonth;
    } else if (basis === 'minggu') {
      weekly = amt;
      daily = amt / 7;
      monthly = (amt / 7) * daysInMonth;
    } else { // bulan
      monthly = amt;
      daily = amt / daysInMonth;
      weekly = (amt / daysInMonth) * 7;
    }

    hintEl.textContent = `≈ ${UI.formatRupiah(daily)} / hari · ${UI.formatRupiah(weekly)} / minggu · ${UI.formatRupiah(monthly)} / bulan`;
  };

  const openBudgetModal = (preselectedCatName = null) => {
    const selectEl = document.getElementById('budget-cat-select');
    const expenseCats = state.categories.filter((c) => c.jenis === 'pengeluaran');

    if (!selectEl) return;

    selectEl.innerHTML = expenseCats
      .map((c) => `<option value="${UI.esc(c.nama)}">${UI.esc(c.nama)}</option>`)
      .join('');

    if (preselectedCatName) {
      selectEl.value = preselectedCatName;
    }

    loadSelectedCatBudget();
    renderActiveBudgetSummary();
    renderPinnedCategoryCheckboxes();
    UI.openModal('modal-budget');
  };

  const loadSelectedCatBudget = () => {
    const selectEl = document.getElementById('budget-cat-select');
    if (!selectEl) return;
    const catName = selectEl.value;
    const b = state.budgets[catName];
    const amountInput = document.getElementById('budget-amount');
    const resetBtn = document.getElementById('btn-reset-cat-budget');

    if (b) {
      setBudgetBasis(b.basis || 'bulan');
      if (amountInput) amountInput.value = b.rawAmount || b.monthly || '';
      resetBtn?.classList.remove('hidden');
    } else {
      setBudgetBasis('bulan');
      if (amountInput) amountInput.value = '';
      resetBtn?.classList.add('hidden');
    }
    updateBudgetConversionHint();
  };

  const saveCategoryBudget = async () => {
    const catName = document.getElementById('budget-cat-select')?.value;
    const amt = parseFloat(document.getElementById('budget-amount')?.value);
    const basis = state.budgetModalBasis;

    if (!catName) { UI.toast('⚠️ Pilih kategori'); return; }
    if (!amt || amt <= 0) { UI.toast('⚠️ Masukkan nominal jatah yang valid'); return; }

    const daysInMonth = getDaysInCurrentMonth();
    let daily = 0, weekly = 0, monthly = 0;

    if (basis === 'hari') {
      daily = amt;
      weekly = amt * 7;
      monthly = amt * daysInMonth;
    } else if (basis === 'minggu') {
      weekly = amt;
      daily = amt / 7;
      monthly = (amt / 7) * daysInMonth;
    } else { // bulan
      monthly = amt;
      daily = amt / daysInMonth;
      weekly = (amt / daysInMonth) * 7;
    }

    state.budgets[catName] = {
      daily,
      weekly,
      monthly,
      basis,
      rawAmount: amt,
      updatedAt: new Date().toISOString()
    };

    Storage.setBudgets(state.budgets);

    // Sync to settings
    state.settings.category_budgets = JSON.stringify(state.budgets);
    Storage.setSettings(state.settings);

    if (state.isOnline && API.isConfigured()) {
      try {
        await API.saveSettings({ category_budgets: JSON.stringify(state.budgets) });
      } catch (e) {
        console.warn('Failed syncing budgets to server:', e);
      }
    }

    UI.closeModal('modal-budget');
    renderCategoryBudgets();
    UI.toast(`✓ Jatah untuk ${catName} berhasil disimpan`);
  };

  const resetCategoryBudget = async () => {
    const catName = document.getElementById('budget-cat-select')?.value;
    if (!catName || !state.budgets[catName]) return;

    if (!confirm(`Hapus jatah/anggaran untuk kategori "${catName}"?`)) return;

    delete state.budgets[catName];
    Storage.setBudgets(state.budgets);

    state.settings.category_budgets = JSON.stringify(state.budgets);
    Storage.setSettings(state.settings);

    if (state.isOnline && API.isConfigured()) {
      try {
        await API.saveSettings({ category_budgets: JSON.stringify(state.budgets) });
      } catch (e) {}
    }

    loadSelectedCatBudget();
    renderActiveBudgetSummary();
    renderCategoryBudgets();
    UI.toast(`✓ Jatah ${catName} dihapus`);
  };

  const renderActiveBudgetSummary = () => {
    const container = document.getElementById('active-budget-summary-list');
    if (!container) return;

    const entries = Object.keys(state.budgets);
    if (entries.length === 0) {
      container.innerHTML = '<div class="text-sm text-muted" style="padding:6px 0;">Belum ada jatah kategori yang diatur.</div>';
      return;
    }

    container.innerHTML = '';
    entries.forEach((catName) => {
      const b = state.budgets[catName];
      const cat = state.categories.find((c) => c.nama === catName) || { emoji: '📌', nama: catName };

      const div = document.createElement('div');
      div.className = 'budget-summary-item';
      div.innerHTML = `
        <div class="budget-summary-left">
          <span>${UI.esc(cat.nama)}</span>
        </div>
        <div class="budget-summary-right">
          <div class="budget-summary-vals">
            <div class="main-val">${UI.formatRupiah(b.daily)}/hr</div>
            <div class="sub-val">${UI.formatRupiah(b.monthly)}/bln</div>
          </div>
          <button class="btn btn-sm" style="padding:3px 8px;font-size:10px;" data-editcat="${UI.esc(cat.nama)}">Edit</button>
        </div>
      `;

      div.querySelector('button').addEventListener('click', () => {
        document.getElementById('budget-cat-select').value = cat.nama;
        loadSelectedCatBudget();
      });

      container.appendChild(div);
    });
  };

  const renderPinnedCategoryCheckboxes = () => {
    const container = document.getElementById('cat-pinned-checkbox-list');
    if (!container) return;

    const expenseCats = state.categories.filter((c) => c.jenis === 'pengeluaran');
    container.innerHTML = '';

    const pinned = Array.isArray(state.pinnedCategories)
      ? state.pinnedCategories
      : expenseCats.map((c) => c.nama);

    expenseCats.forEach((cat) => {
      const isChecked = pinned.includes(cat.nama);
      const row = document.createElement('div');
      row.className = 'cat-pin-item';
      row.innerHTML = `
        <label class="cat-pin-label">
          <input type="checkbox" class="cat-pin-checkbox" value="${UI.esc(cat.nama)}" ${isChecked ? 'checked' : ''}>
          <span>${UI.esc(cat.nama)}</span>
        </label>
      `;

      row.querySelector('input').addEventListener('change', (e) => {
        let currentPinned = Array.isArray(state.pinnedCategories)
          ? [...state.pinnedCategories]
          : expenseCats.map((c) => c.nama);

        if (e.target.checked) {
          if (!currentPinned.includes(cat.nama)) currentPinned.push(cat.nama);
        } else {
          currentPinned = currentPinned.filter((name) => name !== cat.nama);
        }

        state.pinnedCategories = currentPinned;
        Storage.setPinnedCategories(currentPinned);
        renderCategoryBudgets();
      });

      container.appendChild(row);
    });
  };

  // ============================================================
  // DAFTAR TUNGGU STRUK / OCR SCANNING
  // ============================================================

  const triggerPhotoScan = () => {
    document.getElementById('receipt-file-input')?.click();
  };

  const handlePhotoUpload = async (file) => {
    if (!file) return;

    const overlay = document.getElementById('ocr-progress-overlay');
    const bar = document.getElementById('ocr-progress-bar');
    const desc = document.getElementById('ocr-progress-desc');

    overlay?.classList.remove('hidden');
    if (bar) bar.style.width = '10%';
    if (desc) desc.textContent = 'Membaca gambar struk…';

    try {
      const dataUrl = await ReceiptOCR.fileToDataUrl(file);

      const parsed = await ReceiptOCR.scanImage(file, state.categories, (pct, msg) => {
        if (bar) bar.style.width = pct + '%';
        if (desc) desc.textContent = msg;
      });

      const pendingItem = {
        id: 'pending_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        imageUri: dataUrl,
        nominal: parsed.nominal || 0,
        catatan: parsed.catatan || 'Struk Belanja',
        tanggal: parsed.tanggal || UI.today(),
        kategori: parsed.kategori || 'Belanja',
        dibuat_pada: new Date().toISOString(),
        rawText: parsed.rawText || ''
      };

      state.pendingReceipts.unshift(pendingItem);
      Storage.setPendingReceipts(state.pendingReceipts);

      renderPendingInbox();
      UI.toast('✓ Struk masuk ke Daftar Tunggu! Tap untuk cek ulang', 3500);

      // Open pending modal so user can view
      openPendingModal();

    } catch (err) {
      console.error('Scan error:', err);
      UI.toast('✗ Gagal memindai: ' + err.message);
    } finally {
      overlay?.classList.add('hidden');
      const input = document.getElementById('receipt-file-input');
      if (input) input.value = '';
    }
  };

  const renderPendingInbox = () => {
    const count = state.pendingReceipts.length;
    const banner = document.getElementById('pending-inbox-banner');
    const countBadge = document.getElementById('pending-count-badge');
    const quickBadge = document.getElementById('quick-inbox-badge');

    if (countBadge) countBadge.textContent = count;
    if (quickBadge) {
      quickBadge.textContent = count;
      quickBadge.classList.toggle('hidden', count === 0);
    }

    if (banner) {
      banner.classList.toggle('hidden', count === 0);
    }
  };

  const openPendingModal = () => {
    const container = document.getElementById('pending-items-list');
    if (!container) return;

    container.innerHTML = '';
    if (state.pendingReceipts.length === 0) {
      container.appendChild(UI.emptyState('📭', 'Daftar Tunggu Kosong', 'Tidak ada struk atau bukti transfer yang menunggu review.'));
      UI.openModal('modal-pending');
      return;
    }

    state.pendingReceipts.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'pending-card';

      card.innerHTML = `
        <div class="pending-card-top">
          <img src="${item.imageUri}" class="pending-card-img" alt="Foto Struk" title="Tap untuk perbesar">
          <div class="pending-card-info">
            <div class="pending-card-amt">${item.nominal > 0 ? UI.formatRupiah(item.nominal) : 'Nominal belum terdeteksi'}</div>
            <div class="pending-card-note">${UI.esc(item.catatan || 'Struk / Transfer')}</div>
            <div class="pending-card-meta">${UI.esc(item.kategori)} · ${UI.formatDate(item.tanggal)}</div>
          </div>
        </div>
        <div class="pending-card-actions">
          <button class="btn btn-sm btn-primary" style="flex:1;" data-action="approve">✓ Catat Transaksi</button>
          <button class="btn btn-sm" style="border-color:var(--accent-red);color:var(--accent-red);" data-action="delete">✕ Hapus</button>
        </div>
      `;

      // Tap image to preview
      card.querySelector('.pending-card-img').addEventListener('click', () => {
        openPhotoPreview(item.imageUri);
      });

      // Approve -> pre-fills transaction modal
      card.querySelector('[data-action="approve"]').addEventListener('click', () => {
        state.convertingPendingId = item.id;
        UI.closeModal('modal-pending');
        openTxnModal({
          nominal: item.nominal || '',
          catatan: item.catatan || '',
          tanggal: item.tanggal || UI.today(),
          kategori: item.kategori,
          jenis: 'pengeluaran'
        });
      });

      // Delete pending item
      card.querySelector('[data-action="delete"]').addEventListener('click', () => {
        if (!confirm('Hapus struk ini dari daftar tunggu?')) return;
        state.pendingReceipts = state.pendingReceipts.filter((p) => p.id !== item.id);
        Storage.setPendingReceipts(state.pendingReceipts);
        renderPendingInbox();
        openPendingModal();
        UI.toast('✓ Struk dihapus dari daftar tunggu');
      });

      container.appendChild(card);
    });

    UI.openModal('modal-pending');
  };

  const openPhotoPreview = (imgSrc) => {
    const imgEl = document.getElementById('preview-photo-img');
    if (imgEl) imgEl.src = imgSrc;
    UI.openModal('modal-photo-preview');
  };

  // ============================================================
  // MULTI-USER / COUPLE SHARING
  // ============================================================

  const getPairLink = () => {
    const config = Storage.getConfig();
    const payload = {
      gasUrl: config.gasUrl || '',
      token: config.token || '',
      couple: true,
      sender: state.settings.nama_pengguna || 'Pasangan'
    };
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
    const url = new URL(window.location.href);
    url.hash = 'pair=' + encoded;
    url.search = '';
    return url.toString();
  };

  const copyPairLink = () => {
    const link = getPairLink();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(link).then(() => {
        UI.toast('✓ Link pasangan berhasil disalin! Kirim via WA/iMessage 💕');
      }).catch(() => fallbackCopy(link));
    } else {
      fallbackCopy(link);
    }
  };

  const fallbackCopy = (text) => {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    UI.toast('✓ Link pasangan berhasil disalin! 💕');
  };

  const showPairQRCode = () => {
    const link = getPairLink();
    const canvas = document.getElementById('pair-qr-canvas');
    const input = document.getElementById('pair-link-input');

    if (input) input.value = link;

    if (canvas && window.QRCode) {
      window.QRCode.toCanvas(canvas, link, {
        width: 190,
        margin: 1,
        color: { dark: '#222222', light: '#FFFFFF' }
      }, (err) => {
        if (err) console.warn('QR Code generation error:', err);
      });
    }

    UI.openModal('modal-pair-qr');
  };

  // ============================================================
  // SETTINGS
  // ============================================================

  const saveSettings = async () => {
    const settings = {
      nama_pengguna: document.getElementById('set-nama').value.trim(),
      tanggal_gaji:  document.getElementById('set-gaji').value,
      category_budgets: JSON.stringify(state.budgets)
    };

    try {
      if (state.isOnline) await API.saveSettings(settings);
      state.settings = { ...state.settings, ...settings };
      Storage.setSettings(state.settings);
      updateGreeting();
      renderJatah();
      UI.toast('✓ Pengaturan disimpan');
    } catch {
      UI.toast('✗ Gagal menyimpan pengaturan');
    }
  };

  // ============================================================
  // SYNC
  // ============================================================

  const syncData = async (silent = false) => {
    if (!state.isOnline || !API.isConfigured()) return;
    if (!silent) UI.toast('🔄 Menyinkron…');

    try {
      const data = await API.getData();

      state.transactions = (data.transactions || []).sort((a, b) =>
        new Date(b.dibuat_pada || b.tanggal) - new Date(a.dibuat_pada || a.tanggal)
      );
      state.categories = data.categories || [];
      state.settings   = data.settings   || {};

      Storage.setTransactions(state.transactions);
      Storage.setCategories(state.categories);
      Storage.setSettings(state.settings);
      Storage.setLastSync();

      // Process offline queue
      const queue = Storage.getQueue();
      if (queue.length > 0) {
        for (const item of queue) {
          try {
            switch (item.type) {
              case 'addTransaction':    await API.addTransaction(item.data);           break;
              case 'updateTransaction': await API.updateTransaction(item.data);        break;
              case 'deleteTransaction': await API.deleteTransaction(item.data.id);     break;
              case 'addCategory':       await API.addCategory(item.data);              break;
              case 'deleteCategory':    await API.deleteCategory(item.data.id);        break;
            }
          } catch (e) { console.warn('Queue item failed:', item, e); }
        }
        Storage.clearQueue();

        // Re-fetch after queue flush
        const fresh = await API.getData();
        state.transactions = (fresh.transactions || []).sort((a, b) =>
          new Date(b.dibuat_pada || b.tanggal) - new Date(a.dibuat_pada || a.tanggal)
        );
        Storage.setTransactions(state.transactions);
      }

      renderAll();
      if (state.currentScreen !== 'beranda') renderScreen(state.currentScreen);
      if (!silent) UI.toast('✓ Data diperbarui');

    } catch (err) {
      if (!silent) UI.toast('✗ Sinkron gagal: ' + err.message);
      console.warn('Sync error:', err);
    }
  };

  // ============================================================
  // OFFLINE BANNER
  // ============================================================

  const updateOfflineBanner = () => {
    document.getElementById('offline-banner').classList.toggle('hidden', state.isOnline);
  };

  // ============================================================
  // SETUP FLOW
  // ============================================================

  const setupNext = () => {
    document.getElementById('setup-step-instructions').classList.add('hidden');
    document.getElementById('btn-setup-next').classList.add('hidden');
    document.getElementById('btn-demo-mode')?.classList.add('hidden');
    document.getElementById('setup-form').classList.remove('hidden');
  };

  const setupBack = () => {
    document.getElementById('setup-step-instructions').classList.remove('hidden');
    document.getElementById('btn-setup-next').classList.remove('hidden');
    document.getElementById('btn-demo-mode')?.classList.remove('hidden');
    document.getElementById('setup-form').classList.add('hidden');
  };

  const startDemoMode = () => {
    const defaultCategories = [
      { id: 'cat_makanan',    nama: 'Makanan & Minuman', emoji: '🍜', jenis: 'pengeluaran', tipe: 'default' },
      { id: 'cat_transport',  nama: 'Transportasi',       emoji: '🚗', jenis: 'pengeluaran', tipe: 'default' },
      { id: 'cat_belanja',    nama: 'Belanja',             emoji: '🛒', jenis: 'pengeluaran', tipe: 'default' },
      { id: 'cat_rumah',      nama: 'Rumah & Tagihan',     emoji: '🏠', jenis: 'pengeluaran', tipe: 'default' },
      { id: 'cat_kesehatan',  nama: 'Kesehatan',           emoji: '💊', jenis: 'pengeluaran', tipe: 'default' },
      { id: 'cat_hiburan',    nama: 'Hiburan',             emoji: '🎮', jenis: 'pengeluaran', tipe: 'default' },
      { id: 'cat_pendidikan', nama: 'Pendidikan',          emoji: '📚', jenis: 'pengeluaran', tipe: 'default' },
      { id: 'cat_pakaian',    nama: 'Pakaian',             emoji: '👔', jenis: 'pengeluaran', tipe: 'default' },
      { id: 'cat_gaji',       nama: 'Gaji',                emoji: '💰', jenis: 'pemasukan',   tipe: 'default' },
      { id: 'cat_bonus',      nama: 'Bonus & Lainnya',     emoji: '🎁', jenis: 'pemasukan',   tipe: 'default' },
      { id: 'cat_investasi',  nama: 'Investasi',           emoji: '📈', jenis: 'pemasukan',   tipe: 'default' },
    ];

    const todayStr = UI.today();
    const demoTransactions = [
      { id: 'txn_demo_1', tanggal: todayStr, jenis: 'pemasukan', nominal: 5000000, kategori: 'Gaji', catatan: 'Gaji Bulanan', dibuat_pada: new Date().toISOString() },
      { id: 'txn_demo_2', tanggal: todayStr, jenis: 'pengeluaran', nominal: 35000, kategori: 'Makanan & Minuman', catatan: 'Makan Siang & Es Teh', dibuat_pada: new Date().toISOString() },
      { id: 'txn_demo_3', tanggal: todayStr, jenis: 'pengeluaran', nominal: 20000, kategori: 'Transportasi', catatan: 'Bensin Motor', dibuat_pada: new Date().toISOString() },
    ];

    const demoSettings = {
      nama_pengguna: 'Kamu',
      tanggal_gaji: '25',
      setup_done: 'true'
    };

    const demoBudgets = {
      'Makanan & Minuman': { monthly: 1500000, daily: 50000, weekly: 350000, basis: 'bulan', rawAmount: 1500000 },
      'Transportasi':       { monthly: 600000,  daily: 20000, weekly: 140000, basis: 'bulan', rawAmount: 600000 },
      'Belanja':            { monthly: 900000,  daily: 30000, weekly: 210000, basis: 'bulan', rawAmount: 900000 },
      'Hiburan':            { monthly: 450000,  daily: 15000, weekly: 105000, basis: 'bulan', rawAmount: 450000 },
    };

    const demoPending = [
      {
        id: 'pending_demo_1',
        imageUri: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="200" height="200" fill="%23EFEFEB" stroke="%23222222" stroke-width="4"/><text x="100" y="90" font-family="monospace" font-weight="bold" font-size="24" text-anchor="middle" fill="%23222222">STRUK</text><text x="100" y="120" font-family="monospace" font-size="13" text-anchor="middle" fill="%23555555">Indomaret Rp 42.500</text></svg>',
        nominal: 42500,
        catatan: 'Indomaret Point - Kopi & Roti',
        tanggal: todayStr,
        kategori: 'Makanan & Minuman',
        dibuat_pada: new Date().toISOString()
      }
    ];

    Storage.setConfig({ gasUrl: 'demo', token: '' });
    Storage.setTransactions(demoTransactions);
    Storage.setCategories(defaultCategories);
    Storage.setSettings(demoSettings);
    Storage.setBudgets(demoBudgets);
    Storage.setPendingReceipts(demoPending);
    Storage.setLastSync();

    API.init('demo', '');

    state.transactions    = demoTransactions;
    state.categories      = defaultCategories;
    state.settings        = demoSettings;
    state.budgets         = demoBudgets;
    state.pendingReceipts = demoPending;
    state.isOnline        = true;

    showApp();
    bindEvents();
    renderAll();
    UI.toast('Mode Demo aktif! Coba tambah atau edit transaksi 🎉');
  };

  const setupSave = async () => {
    const gasUrl = document.getElementById('setup-url').value.trim();
    const token  = document.getElementById('setup-token').value.trim();
    const nama   = document.getElementById('setup-nama').value.trim();
    const gaji   = document.getElementById('setup-gaji').value || '25';

    if (!gasUrl) { UI.toast('⚠️ Masukkan URL Apps Script'); return; }
    if (!gasUrl.includes('script.google.com')) {
      UI.toast('⚠️ URL harus dari script.google.com'); return;
    }

    const btn = document.getElementById('btn-setup-save');
    btn.textContent = 'Menghubungkan…'; btn.disabled = true;

    try {
      API.init(gasUrl, token);

      // Initialize remote sheets
      await API.setup(token);
      await API.saveSettings({ nama_pengguna: nama, tanggal_gaji: gaji, setup_done: 'true' });

      // Fetch initial data
      const data = await API.getData();
      state.transactions = data.transactions || [];
      state.categories   = data.categories   || [];
      state.settings     = data.settings     || {};
      state.isOnline     = true;

      Storage.setConfig({ gasUrl, token });
      Storage.setTransactions(state.transactions);
      Storage.setCategories(state.categories);
      Storage.setSettings(state.settings);
      Storage.setLastSync();

      showApp();
      bindEvents();
      renderAll();
      UI.toast('✓ Dompetku siap! Selamat mencatat 🎉');

    } catch (err) {
      UI.toast('✗ Gagal: ' + err.message);
      console.error('Setup error:', err);
    } finally {
      btn.textContent = 'Mulai Dompetku →'; btn.disabled = false;
    }
  };

  // ============================================================
  // EVENT BINDING
  // ============================================================

  const bindEvents = () => {
    // ---- Bottom nav ----
    document.querySelectorAll('#bottom-nav .nav-item[data-screen]').forEach((btn) => {
      btn.addEventListener('click', () => goTo(btn.dataset.screen));
    });

    // ---- FAB: add transaction ----
    document.getElementById('btn-tambah').addEventListener('click', () => openTxnModal());

    // ---- Beranda & Theme links ----
    document.getElementById('btn-refresh').addEventListener('click', () => syncData());
    document.getElementById('btn-theme-toggle')?.addEventListener('click', toggleTheme);
    document.getElementById('btn-setting-theme-toggle')?.addEventListener('click', toggleTheme);
    document.getElementById('btn-toggle-peek')?.addEventListener('click', toggleBalancePeek);

    // ---- Quick Actions & Struk OCR ----
    document.getElementById('btn-txn-scan-photo')?.addEventListener('click', () => {
      UI.closeModal('modal-transaksi');
      triggerPhotoScan();
    });
    document.getElementById('btn-quick-inbox')?.addEventListener('click', openPendingModal);
    document.getElementById('btn-open-pending-list')?.addEventListener('click', openPendingModal);
    document.getElementById('btn-add-more-pending')?.addEventListener('click', triggerPhotoScan);

    document.getElementById('receipt-file-input')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handlePhotoUpload(file);
    });

    const closePendingModal = () => UI.closeModal('modal-pending');
    document.getElementById('btn-close-pending-modal')?.addEventListener('click', closePendingModal);
    document.getElementById('modal-pending')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closePendingModal();
    });

    const closePreviewModal = () => UI.closeModal('modal-photo-preview');
    document.getElementById('btn-close-preview-modal')?.addEventListener('click', closePreviewModal);
    document.getElementById('modal-photo-preview')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closePreviewModal();
    });

    // ---- Couple / Partner Pairing ----
    document.getElementById('btn-copy-pair-link')?.addEventListener('click', copyPairLink);
    document.getElementById('btn-modal-copy-pair-link')?.addEventListener('click', copyPairLink);
    document.getElementById('btn-show-pair-qr')?.addEventListener('click', showPairQRCode);

    const closePairModal = () => UI.closeModal('modal-pair-qr');
    document.getElementById('btn-close-pair-modal')?.addEventListener('click', closePairModal);
    document.getElementById('modal-pair-qr')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closePairModal();
    });

    // ---- Clipboard Paste for Image / Transfer Screenshot ----
    window.addEventListener('paste', (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.indexOf('image') !== -1) {
          const file = item.getAsFile();
          if (file) handlePhotoUpload(file);
          break;
        }
      }
    });

    // ---- Timeframe switcher ----
    document.querySelectorAll('#timeframe-toggle .timeframe-btn').forEach((btn) => {
      btn.addEventListener('click', () => setTimeframe(btn.dataset.timeframe));
    });

    // ---- Budget modal ----
    document.getElementById('btn-open-budget-modal')?.addEventListener('click', () => openBudgetModal());
    document.getElementById('btn-setting-open-budget')?.addEventListener('click', () => openBudgetModal());

    document.getElementById('btn-budget-basis-hari')?.addEventListener('click', () => setBudgetBasis('hari'));
    document.getElementById('btn-budget-basis-minggu')?.addEventListener('click', () => setBudgetBasis('minggu'));
    document.getElementById('btn-budget-basis-bulan')?.addEventListener('click', () => setBudgetBasis('bulan'));

    document.getElementById('budget-cat-select')?.addEventListener('change', loadSelectedCatBudget);
    document.getElementById('budget-amount')?.addEventListener('input', updateBudgetConversionHint);

    document.getElementById('btn-save-cat-budget')?.addEventListener('click', saveCategoryBudget);
    document.getElementById('btn-reset-cat-budget')?.addEventListener('click', resetCategoryBudget);

    const closeBudgetModal = () => UI.closeModal('modal-budget');
    document.getElementById('btn-close-budget-modal')?.addEventListener('click', closeBudgetModal);
    document.getElementById('modal-budget')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeBudgetModal();
    });

    // ---- Transaction modal ----
    document.getElementById('btn-type-out').addEventListener('click', () => setActiveType('pengeluaran'));
    document.getElementById('btn-type-in' ).addEventListener('click', () => setActiveType('pemasukan'));
    document.getElementById('btn-save-txn').addEventListener('click', saveTxn);
    document.getElementById('btn-delete-txn').addEventListener('click', deleteTxn);

    const closeTxnModal = () => UI.closeModal('modal-transaksi');
    document.getElementById('btn-close-txn-modal').addEventListener('click', closeTxnModal);
    document.getElementById('modal-transaksi').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeTxnModal();
    });

    // ---- Detail modal ----
    const closeDetailModal = () => UI.closeModal('modal-detail');
    document.getElementById('btn-close-detail').addEventListener('click', closeDetailModal);
    document.getElementById('modal-detail').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeDetailModal();
    });

    // ---- Category modal ----
    document.getElementById('btn-add-cat').addEventListener('click', () => UI.openModal('modal-kategori'));
    document.getElementById('btn-save-cat').addEventListener('click', saveNewCategory);
    document.getElementById('new-cat-type-out').addEventListener('click', () => {
      document.getElementById('new-cat-type-out').classList.add('active');
      document.getElementById('new-cat-type-in' ).classList.remove('active');
    });
    document.getElementById('new-cat-type-in').addEventListener('click', () => {
      document.getElementById('new-cat-type-in' ).classList.add('active');
      document.getElementById('new-cat-type-out').classList.remove('active');
    });
    const closeCatModal = () => UI.closeModal('modal-kategori');
    document.getElementById('btn-close-cat-modal').addEventListener('click', closeCatModal);
    document.getElementById('modal-kategori').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeCatModal();
    });

    // ---- Settings ----
    document.getElementById('btn-save-settings').addEventListener('click', saveSettings);
    document.getElementById('btn-upload-logo')?.addEventListener('click', () => {
      document.getElementById('logo-file-input')?.click();
    });
    document.getElementById('logo-file-input')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handleLogoUpload(file);
      e.target.value = '';
    });
    document.querySelectorAll('.logo-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => generatePresetLogo(btn.dataset.bg, btn.dataset.fg));
    });
    document.getElementById('btn-reset-logo')?.addEventListener('click', resetCustomLogo);
    document.getElementById('btn-manual-sync').addEventListener('click', () => syncData());
    document.getElementById('btn-change-url').addEventListener('click', () => {
      if (confirm('Ubah URL Apps Script? Koneksi saat ini akan diatur ulang.')) {
        Storage.remove('config');
        location.reload();
      }
    });
    document.getElementById('btn-reset').addEventListener('click', () => {
      if (confirm('Reset semua data lokal?\nData di Google Sheets TIDAK akan terhapus.')) {
        Storage.clear();
        location.reload();
      }
    });

    // ---- Swipe down to close modals (iOS UX) ----
    document.querySelectorAll('.modal-sheet').forEach((sheet) => {
      let startY = 0;
      sheet.addEventListener('touchstart', (e) => { startY = e.touches[0].clientY; }, { passive: true });
      sheet.addEventListener('touchend', (e) => {
        const dy = e.changedTouches[0].clientY - startY;
        if (dy > 80) {
          const overlay = sheet.closest('.modal-overlay');
          if (overlay) overlay.classList.remove('open');
        }
      }, { passive: true });
    });
  };

  // ============================================================
  // SETUP PAGE EVENTS (always bound, even before app loads)
  // ============================================================

  document.getElementById('btn-setup-next').addEventListener('click', setupNext);
  document.getElementById('btn-setup-back').addEventListener('click', setupBack);
  document.getElementById('btn-setup-save').addEventListener('click', setupSave);
  document.getElementById('btn-demo-mode')?.addEventListener('click', startDemoMode);

  // ============================================================
  // KICK OFF
  // ============================================================

  document.addEventListener('DOMContentLoaded', init);

  // Public API
  return { goTo };
})();
