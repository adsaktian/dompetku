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
    txnSource:           'digital', // 'cash' | 'digital'
    transferDir:         'digital->cash', // 'digital->cash' | 'cash->digital'
    selectedCalDate:     null,
    saldo: {
      cash: 0,
      digital: 0,
      initialCash: 0,
      initialDigital: 0,
      monthExpense: 0,
      monthCashExpense: 0,
      monthDigitalExpense: 0,
    },
  };

  const CAT_COLORS = [
    '#F43F5E', '#6366F1', '#10B981', '#F59E0B',
    '#3B82F6', '#EC4899', '#8B5CF6', '#14B8A6',
  ];

  // ============================================================
  // LANGUAGE (i18n)
  // ============================================================

  const applyLanguage = (lang, shouldRender = false) => {
    const chosen = lang === 'en' ? 'en' : 'id';
    I18N.setLang(chosen);
    Storage.setLang(chosen);
    I18N.translateDOM();

    document.querySelectorAll('#lang-quick-toggle .lang-quick-btn, #setting-lang-toggle .lang-quick-btn')
      .forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.lang === chosen);
      });

    if (shouldRender) {
      renderAll();
      if (state.currentScreen !== 'beranda') renderScreen(state.currentScreen);
      applyTheme(state.theme);
    }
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
    applyLanguage(Storage.getLang(), false);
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

  const migrateAndComputeSaldo = () => {
    // Migration check: if no split saldo stored yet, tag legacy transactions as 'digital'
    const storedSaldo = Storage.getBalances();
    let migrated = false;
    state.transactions.forEach((t) => {
      if (!t.sumber_dana) {
        t.sumber_dana = 'digital';
        migrated = true;
      }
    });
    if (migrated && state.transactions.length > 0) {
      Storage.setTransactions(state.transactions);
    }

    let cash = 0;
    let digital = 0;
    const currentMo = UI.currentMonth();
    let monthCashExp = 0;
    let monthDigitalExp = 0;

    state.transactions.forEach((t) => {
      const amt = parseFloat(t.nominal) || 0;
      const src = t.sumber_dana || 'digital';
      const inCurrentMonth = t.tanggal?.startsWith(currentMo);

      if (t.jenis === 'pemasukan') {
        if (src === 'cash') cash += amt;
        else digital += amt;
      } else if (t.jenis === 'pengeluaran') {
        if (src === 'cash') {
          cash -= amt;
          if (inCurrentMonth) monthCashExp += amt;
        } else {
          digital -= amt;
          if (inCurrentMonth) monthDigitalExp += amt;
        }
      } else if (t.jenis === 'transfer') {
        if (src === 'digital->cash') {
          digital -= amt;
          cash += amt;
        } else if (src === 'cash->digital') {
          cash -= amt;
          digital += amt;
        }
      }
    });

    // If migrating from legacy with no cash transactions, cash stays 0 & digital holds all
    const initialCash = Math.max(cash, 0) + monthCashExp;
    const initialDigital = Math.max(digital, 0) + monthDigitalExp;

    state.saldo = {
      cash,
      digital,
      initialCash,
      initialDigital,
      monthExpense: monthCashExp + monthDigitalExp,
      monthCashExpense: monthCashExp,
      monthDigitalExpense: monthDigitalExp,
    };

    if (!storedSaldo || migrated) {
      Storage.setBalances({
        cash: state.saldo.cash,
        digital: state.saldo.digital,
        initialCash: state.saldo.initialCash,
        initialDigital: state.saldo.initialDigital,
      });
    } else {
      Storage.setBalances({
        cash: state.saldo.cash,
        digital: state.saldo.digital,
        initialCash: state.saldo.initialCash,
        initialDigital: state.saldo.initialDigital,
      });
    }
  };

  const renderHeaderBalance = () => {
    migrateAndComputeSaldo();
    const { cash, digital, initialCash, initialDigital, monthExpense } = state.saldo;
    const totalBalance = cash + digital;
    const totalInitial = initialCash + initialDigital;
    const pctUsed = totalInitial > 0 ? Math.min(100, Math.round((monthExpense / totalInitial) * 100)) : 0;

    const valEl     = document.getElementById('header-total-balance');
    const ratioEl   = document.getElementById('balance-usage-ratio');
    const cashEl    = document.getElementById('cash-remaining');
    const cashSubEl = document.getElementById('cash-initial');
    const digEl     = document.getElementById('digital-remaining');
    const digSubEl  = document.getElementById('digital-initial');
    const segBar    = document.getElementById('balance-segmented-bar');
    const iconEl    = document.getElementById('peek-icon');
    if (!valEl) return;

    if (state.hideBalance) {
      valEl.textContent = 'Rp ••••••••';
      if (ratioEl)   ratioEl.textContent   = '••% • Rp •••••• / Rp ••••••';
      if (cashEl)    cashEl.textContent    = 'Rp ••••••';
      if (cashSubEl) cashSubEl.textContent = I18N.t('from_initial', { amount: 'Rp ••••••' });
      if (digEl)     digEl.textContent     = 'Rp ••••••';
      if (digSubEl)  digSubEl.textContent  = I18N.t('from_initial', { amount: 'Rp ••••••' });
      if (iconEl)    iconEl.textContent    = I18N.t('show_btn');
    } else {
      valEl.textContent = UI.formatRupiah(totalBalance);
      if (ratioEl) {
        ratioEl.textContent = I18N.t('balance_ratio', {
          pct: pctUsed,
          used: UI.formatRupiah(monthExpense),
          initial: UI.formatRupiah(totalInitial),
        });
      }
      if (cashEl)    cashEl.textContent    = (cash < 0 ? '−' : '') + UI.formatRupiah(cash);
      if (cashSubEl) cashSubEl.textContent = I18N.t('from_initial', { amount: UI.formatRupiah(initialCash) });
      if (digEl)     digEl.textContent     = (digital < 0 ? '−' : '') + UI.formatRupiah(digital);
      if (digSubEl)  digSubEl.textContent  = I18N.t('from_initial', { amount: UI.formatRupiah(initialDigital) });
      if (iconEl)    iconEl.textContent    = I18N.t('hide_btn');
    }

    // Render 24-segment dotted progress bar (Cash green, Digital blue, Used dark gray)
    if (segBar) {
      const TOTAL_SEGS = 24;
      const denom = Math.max(totalInitial, Math.max(cash, 0) + Math.max(digital, 0) + monthExpense, 1);
      const cashSegs    = Math.round((Math.max(cash, 0) / denom) * TOTAL_SEGS);
      const digitalSegs = Math.round((Math.max(digital, 0) / denom) * TOTAL_SEGS);
      const usedSegs    = Math.max(0, TOTAL_SEGS - cashSegs - digitalSegs);

      let html = '';
      for (let i = 0; i < cashSegs; i++)    html += '<span class="seg-dot seg-cash"></span>';
      for (let i = 0; i < digitalSegs; i++) html += '<span class="seg-dot seg-digital"></span>';
      for (let i = 0; i < usedSegs; i++)    html += '<span class="seg-dot seg-used"></span>';
      segBar.innerHTML = html;
    }
  };

  const toggleBalancePeek = () => {
    state.hideBalance = !state.hideBalance;
    Storage.setHideBalance(state.hideBalance);
    renderHeaderBalance();
  };

  const updateGreeting = () => {
    const nama = state.settings.nama_pengguna || '';
    document.getElementById('greeting-name').textContent = nama
      ? I18N.t('hello_name', { name: nama })
      : I18N.t('hello');
    const now = new Date();
    document.getElementById('current-month-label').textContent =
      now.toLocaleDateString(I18N.getLocale(), { month: 'long', year: 'numeric' });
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
      labelEl.textContent  = I18N.t('jatah_hari_ini');
      displayAmount        = dailySafe;
      metaEl.textContent   = daysLeft === 0
        ? I18N.t('payday_today')
        : I18N.t('days_to_payday', { days: daysLeft, date: tanggalGaji });
    } else if (tf === 'minggu') {
      labelEl.textContent  = I18N.t('jatah_minggu_ini');
      displayAmount        = dailySafe * Math.min(daysLeft || 7, 7);
      metaEl.textContent   = I18N.t('week_estimate', { days: daysLeft });
    } else { // bulan
      labelEl.textContent  = I18N.t('jatah_bulan_ini');
      displayAmount        = sisa;
      metaEl.textContent   = I18N.t('cycle_remaining');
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

    const tfTitles = {
      hari: I18N.t('cat_budget_hari'),
      minggu: I18N.t('cat_budget_minggu'),
      bulan: I18N.t('cat_budget_bulan'),
    };
    if (titleEl) titleEl.textContent = tfTitles[tf] || I18N.t('cat_budget_hari');

    let expenseCats = state.categories.filter((c) => c.jenis === 'pengeluaran');
    if (!listEl) return;

    // Filter by pinned categories if customized by user
    if (Array.isArray(state.pinnedCategories) && state.pinnedCategories.length > 0) {
      expenseCats = expenseCats.filter((c) => state.pinnedCategories.includes(c.nama));
    }

    listEl.innerHTML = '';
    if (expenseCats.length === 0) {
      listEl.innerHTML = `<div class="text-sm text-muted" style="padding:12px 0;">${UI.esc(I18N.t('no_pinned_cats'))}</div>`;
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
          ? I18N.t('remaining_prefix', { amount: UI.formatRupiah(remaining) })
          : I18N.t('over_prefix', { amount: UI.formatRupiah(Math.abs(remaining)) });

        statHtml = `<div class="cat-budget-stat ${colorClass}">${remainingText}</div>`;
        trackHtml = `
          <div class="cat-budget-track">
            <div class="cat-budget-fill ${colorClass}" style="width:${Math.min(pct, 100).toFixed(1)}%"></div>
          </div>
        `;
      } else {
        statHtml = `<div class="cat-budget-stat unset">${UI.esc(I18N.t('set_budget_cta'))}</div>`;
        trackHtml = `
          <div class="cat-budget-track">
            <div class="cat-budget-fill" style="width:0%"></div>
          </div>
        `;
      }

      const targetText = hasBudget
        ? I18N.t('budget_prefix', { amount: UI.formatRupiah(target) })
        : I18N.t('not_limited');

      card.innerHTML = `
        <div class="cat-budget-header">
          <div class="cat-budget-title">
            <span>${UI.esc(cat.nama)}</span>
          </div>
          ${statHtml}
        </div>
        <div class="cat-budget-details">
          <span>${UI.esc(I18N.t('spent_prefix', { amount: UI.formatRupiah(spent) }))}</span>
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
  // STATISTIK & KALENDER AKTIVITAS
  // ============================================================

  const changeStatMonth = (delta) => {
    const [yr, mo] = state.selectedMonth.split('-').map(Number);
    const d = new Date(yr, mo - 1 + delta, 1);
    state.selectedMonth = [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
    ].join('-');
    // Auto-select today if returning to current month, else null (show month summary)
    const todayStr = UI.today();
    state.selectedCalDate = todayStr.startsWith(state.selectedMonth) ? todayStr : null;
    renderSummaryData();
  };

  const renderRingkasan = () => {
    const todayStr = UI.today();
    if (!state.selectedCalDate && todayStr.startsWith(state.selectedMonth)) {
      state.selectedCalDate = todayStr;
    }
    renderSummaryData();
  };

  const renderSummaryData = () => {
    const [yr, mo] = state.selectedMonth.split('-').map(Number);
    const monthLabelEl = document.getElementById('stat-month-label');
    if (monthLabelEl) {
      const d = new Date(yr, mo - 1, 1);
      monthLabelEl.textContent = d.toLocaleDateString(I18N.getLocale(), { month: 'short', year: 'numeric' }).toUpperCase();
    }

    const monthTxns = state.transactions.filter((t) => t.tanggal?.startsWith(state.selectedMonth));
    const incTxns   = monthTxns.filter((t) => t.jenis === 'pemasukan');
    const expTxns   = monthTxns.filter((t) => t.jenis === 'pengeluaran');

    const inc  = incTxns.reduce((s, t) => s + (parseFloat(t.nominal) || 0), 0);
    const exp  = expTxns.reduce((s, t) => s + (parseFloat(t.nominal) || 0), 0);
    const net  = inc - exp;
    const days = new Date(yr, mo, 0).getDate();

    document.getElementById('sum-income').textContent  = UI.formatRupiah(inc);
    document.getElementById('sum-expense').textContent = UI.formatRupiah(exp);
    const expCardEl = document.getElementById('sum-expense-card');
    if (expCardEl) expCardEl.textContent = UI.formatRupiah(exp);

    const netEl = document.getElementById('sum-net');
    netEl.textContent = (net >= 0 ? '+' : '−') + UI.formatRupiah(Math.abs(net));
    netEl.className   = 'bento-hero-val ' + (net >= 0 ? 'text-income' : 'text-expense');

    const countText = `${monthTxns.length} ${I18N.getLang() === 'en' ? 'transactions' : 'transaksi'}`;
    document.getElementById('sum-count').textContent = countText;

    const avgWrap = document.getElementById('sum-avg-wrap');
    if (avgWrap) {
      avgWrap.innerHTML = I18N.t('rata_harian', { amount: `<strong id="sum-avg">${UI.formatRupiah(exp / days)}</strong>` });
    }

    // Per-category breakdown & Stacked Multi-Color Progress Bar
    const breakdown  = document.getElementById('cat-breakdown');
    const stackedBar = document.getElementById('stat-stacked-bar');
    const catMap     = {};

    expTxns.forEach((t) => {
      const cat = state.categories.find((c) => c.nama === t.kategori) || { nama: t.kategori };
      if (!catMap[cat.nama]) catMap[cat.nama] = { ...cat, total: 0 };
      catMap[cat.nama].total += parseFloat(t.nominal) || 0;
    });

    const sorted = Object.values(catMap).sort((a, b) => b.total - a.total);
    const maxVal = sorted[0]?.total || 1;
    const totalExp = sorted.reduce((s, c) => s + c.total, 0) || 1;

    const metaEl = document.getElementById('stat-summary-meta');
    if (metaEl) {
      metaEl.textContent = I18N.t('stat_summary_meta', {
        txns: monthTxns.length,
        cats: sorted.length,
      });
    }

    if (stackedBar) {
      stackedBar.innerHTML = '';
      if (sorted.length > 0 && exp > 0) {
        sorted.forEach((cat, idx) => {
          const color = CAT_COLORS[idx % CAT_COLORS.length];
          const pct   = ((cat.total / totalExp) * 100).toFixed(2);
          const seg   = document.createElement('div');
          seg.className = 'stacked-seg';
          seg.style.width = `${pct}%`;
          seg.style.background = color;
          seg.title = `${cat.nama}: ${UI.formatRupiah(cat.total)}`;
          stackedBar.appendChild(seg);
        });
      }
    }

    breakdown.innerHTML = '';
    if (sorted.length === 0) {
      breakdown.appendChild(UI.emptyState('', I18N.t('no_expense_month')));
    } else {
      sorted.forEach((cat, idx) => {
        const color = CAT_COLORS[idx % CAT_COLORS.length];
        const pct = ((cat.total / maxVal) * 100).toFixed(1);
        const sharePct = Math.round((cat.total / totalExp) * 100);
        const div = document.createElement('div');
        div.className = 'breakdown-item';
        div.innerHTML = `
          <span class="breakdown-dot" style="background:${color}"></span>
          <div class="breakdown-info">
            <div class="breakdown-name">${UI.esc(cat.nama)} <span class="text-muted" style="font-weight:500;">(${sharePct}%)</span></div>
            <div class="breakdown-track">
              <div class="breakdown-fill" style="width:${pct}%;background:${color};"></div>
            </div>
          </div>
          <div class="breakdown-amt text-expense">${UI.formatRupiah(cat.total, true)}</div>
        `;
        breakdown.appendChild(div);
      });
    }

    renderPendingInbox();
    renderActivityCalendar(monthTxns, yr, mo);
    renderSelectedDateDetail(monthTxns);
  };

  const renderActivityCalendar = (monthTxns, yr, mo) => {
    const weekdaysEl = document.getElementById('cal-weekdays');
    const gridEl     = document.getElementById('activity-calendar-grid');
    if (!weekdaysEl || !gridEl) return;

    const weekdays = I18N.getLang() === 'en'
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    weekdaysEl.innerHTML = weekdays.map((w) => `<div>${w}</div>`).join('');

    // Aggregate daily expense & transaction count
    const dayStats = {};
    let maxDailyExp = 0;

    monthTxns.forEach((t) => {
      if (!t.tanggal) return;
      if (!dayStats[t.tanggal]) dayStats[t.tanggal] = { count: 0, expense: 0 };
      dayStats[t.tanggal].count += 1;
      if (t.jenis === 'pengeluaran') {
        dayStats[t.tanggal].expense += parseFloat(t.nominal) || 0;
        if (dayStats[t.tanggal].expense > maxDailyExp) {
          maxDailyExp = dayStats[t.tanggal].expense;
        }
      }
    });

    const firstDay = new Date(yr, mo - 1, 1).getDay(); // 0=Sun..6=Sat
    const startOffset = (firstDay + 6) % 7; // Monday = 0
    const daysInMonth = new Date(yr, mo, 0).getDate();

    gridEl.innerHTML = '';

    for (let i = 0; i < startOffset; i++) {
      const empty = document.createElement('div');
      empty.className = 'cal-cell empty';
      gridEl.appendChild(empty);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${yr}-${String(mo).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const stat = dayStats[dateStr] || { count: 0, expense: 0 };

      let heat = 'heat-0';
      if (stat.expense > 0 && maxDailyExp > 0) {
        const ratio = stat.expense / maxDailyExp;
        if (ratio >= 0.75)      heat = 'heat-4';
        else if (ratio >= 0.45) heat = 'heat-3';
        else if (ratio >= 0.20) heat = 'heat-2';
        else                    heat = 'heat-1';
      } else if (stat.count > 0) {
        heat = 'heat-1';
      }

      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `cal-cell ${heat}` + (state.selectedCalDate === dateStr ? ' selected' : '');
      cell.innerHTML = `
        <span>${day}</span>
        ${stat.count > 0 ? `<span class="cal-count-badge">${stat.count}</span>` : ''}
      `;
      cell.addEventListener('click', () => {
        state.selectedCalDate = (state.selectedCalDate === dateStr) ? null : dateStr;
        renderActivityCalendar(monthTxns, yr, mo);
        renderSelectedDateDetail(monthTxns);
      });
      gridEl.appendChild(cell);
    }
  };

  const renderSelectedDateDetail = (monthTxns) => {
    const titleEl = document.getElementById('cal-selected-date-title');
    const metaEl  = document.getElementById('cal-selected-date-meta');
    const totalEl = document.getElementById('cal-selected-date-total');
    const listEl  = document.getElementById('riwayat-list');
    if (!listEl) return;

    const targetDate = state.selectedCalDate;
    const filtered = targetDate
      ? monthTxns.filter((t) => t.tanggal === targetDate)
      : monthTxns;

    const expTotal = filtered
      .filter((t) => t.jenis === 'pengeluaran')
      .reduce((s, t) => s + (parseFloat(t.nominal) || 0), 0);

    if (titleEl) {
      titleEl.textContent = targetDate
        ? I18N.t('rincian_tanggal', { date: UI.formatDate(targetDate, 'full') })
        : I18N.t('rincian_bulan_ini');
    }
    if (metaEl) {
      metaEl.textContent = `${filtered.length} ${I18N.getLang() === 'en' ? 'transactions' : 'transaksi'}`;
    }
    if (totalEl) {
      totalEl.textContent = expTotal > 0 ? `−${UI.formatRupiah(expTotal)}` : UI.formatRupiah(0);
    }

    listEl.innerHTML = '';
    if (filtered.length === 0) {
      listEl.appendChild(UI.emptyState('', targetDate ? I18N.t('no_txn_day') : I18N.t('no_txn_month')));
      return;
    }

    const groups = UI.groupByDate(filtered);
    const sortedDates = Object.keys(groups).sort().reverse();
    sortedDates.forEach((date) => {
      if (!targetDate) {
        const sep = document.createElement('div');
        sep.className   = 'date-sep';
        sep.textContent = UI.formatDate(date, 'full');
        listEl.appendChild(sep);
      }
      groups[date].forEach((txn) => {
        listEl.appendChild(UI.txnItem(txn, state.categories, openDetail));
      });
    });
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
      ? I18N.t('status_demo')
      : API.isConfigured()
        ? (state.isOnline ? I18N.t('status_connected') : I18N.t('status_offline'))
        : I18N.t('status_unconfigured');

    const lastSync = Storage.getLastSync();
    const syncEl   = document.getElementById('last-sync-label');
    syncEl.textContent = lastSync
      ? new Date(lastSync).toLocaleString(I18N.getLocale(), { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })
      : I18N.t('never');

    const settingBtn = document.getElementById('btn-setting-theme-toggle');
    if (settingBtn) {
      settingBtn.textContent = state.theme === 'dark' ? I18N.t('active') : I18N.t('inactive');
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
    document.getElementById('modal-txn-title').textContent = txn && txn.id
      ? I18N.t('edit_transaksi')
      : I18N.t('catat_transaksi');

    // Show "Foto Struk / TF" option only when adding new transaction
    document.getElementById('txn-scan-option-wrap')?.classList.toggle('hidden', !!(txn && txn.id));

    const jenis = txn?.jenis || 'pengeluaran';
    state.catType = jenis;

    if (jenis === 'transfer') {
      setTransferDir(txn?.sumber_dana === 'cash->digital' ? 'cash->digital' : 'digital->cash');
    } else {
      setTxnSource(txn?.sumber_dana === 'cash' ? 'cash' : 'digital');
    }

    setActiveType(jenis);

    if (jenis !== 'transfer') {
      renderCatGrid(txn?.kategori ?? null);
    }
    document.getElementById('btn-delete-txn').classList.toggle('hidden', !(txn && txn.id));

    UI.openModal('modal-transaksi');
    // Focus amount after transition
    setTimeout(() => document.getElementById('txn-amount').focus(), 350);
  };

  const setTxnSource = (src) => {
    state.txnSource = src === 'cash' ? 'cash' : 'digital';
    document.getElementById('btn-src-digital')?.classList.toggle('active', state.txnSource === 'digital');
    document.getElementById('btn-src-cash')?.classList.toggle('active', state.txnSource === 'cash');
  };

  const setTransferDir = (dir) => {
    state.transferDir = dir === 'cash->digital' ? 'cash->digital' : 'digital->cash';
    document.getElementById('btn-tf-d2c')?.classList.toggle('active', state.transferDir === 'digital->cash');
    document.getElementById('btn-tf-c2d')?.classList.toggle('active', state.transferDir === 'cash->digital');
  };

  const setActiveType = (type) => {
    document.getElementById('btn-type-out')?.classList.toggle('active', type === 'pengeluaran');
    document.getElementById('btn-type-in')?.classList.toggle('active', type === 'pemasukan');
    document.getElementById('btn-type-transfer')?.classList.toggle('active', type === 'transfer');

    const isTransfer = type === 'transfer';
    document.getElementById('txn-source-group')?.classList.toggle('hidden', isTransfer);
    document.getElementById('txn-cat-group')?.classList.toggle('hidden', isTransfer);
    document.getElementById('txn-transfer-group')?.classList.toggle('hidden', !isTransfer);

    state.catType = type;
    state.showAllCats = false;
    if (!isTransfer) {
      renderCatGrid(state.selectedCat?.nama ?? null);
    }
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
    const isTransfer = state.catType === 'transfer';

    if (!amount || amount <= 0) { UI.toast(I18N.t('toast_invalid_amount')); return; }
    if (!isTransfer && !state.selectedCat) { UI.toast(I18N.t('toast_pick_cat')); return; }

    const txn = {
      jenis:       state.catType,
      nominal:     amount,
      kategori:    isTransfer ? 'Pindah Saldo' : state.selectedCat.nama,
      catatan:     note || (isTransfer ? (state.transferDir === 'digital->cash' ? I18N.t('tf_digital_to_cash') : I18N.t('tf_cash_to_digital')) : ''),
      tanggal:     date,
      sumber_dana: isTransfer ? state.transferDir : state.txnSource,
    };

    const btn = document.getElementById('btn-save-txn');
    btn.textContent = I18N.t('saving'); btn.disabled = true;

    try {
      if (state.editingTxnId) {
        txn.id = state.editingTxnId;
        if (state.isOnline) {
          await API.updateTransaction(txn);
        } else {
          Storage.addToQueue({ type: 'updateTransaction', data: txn });
        }
        state.transactions = state.transactions.map((t) => t.id === txn.id ? { ...t, ...txn } : t);
        UI.toast(I18N.t('toast_txn_updated'));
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
        UI.toast(I18N.t('toast_txn_saved'));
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
      UI.toast(I18N.t('toast_save_failed', { err: err.message }));
    } finally {
      btn.textContent = I18N.t('save'); btn.disabled = false;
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

    const now = new Date();
    const ym  = UI.currentMonth();
    const dStr = (dayOffset) => {
      const dt = new Date(now.getFullYear(), now.getMonth(), Math.max(1, now.getDate() - dayOffset));
      return `${ym}-${String(dt.getDate()).padStart(2, '0')}`;
    };

    const todayStr = UI.today();
    const demoTransactions = [
      { id: 'txn_demo_1', tanggal: dStr(10), jenis: 'pemasukan',   nominal: 16000000, kategori: 'Gaji',              catatan: 'Gaji Bulanan',          sumber_dana: 'digital',       dibuat_pada: new Date().toISOString() },
      { id: 'txn_demo_2', tanggal: dStr(8),  jenis: 'transfer',    nominal: 2000000,  kategori: 'Pindah Saldo',      catatan: 'Tarik Tunai ATM',       sumber_dana: 'digital->cash', dibuat_pada: new Date().toISOString() },
      { id: 'txn_demo_3', tanggal: dStr(5),  jenis: 'pengeluaran', nominal: 850000,   kategori: 'Belanja',           catatan: 'Belanja Bulanan',       sumber_dana: 'digital',       dibuat_pada: new Date().toISOString() },
      { id: 'txn_demo_4', tanggal: dStr(3),  jenis: 'pengeluaran', nominal: 450000,   kategori: 'Rumah & Tagihan',   catatan: 'Token Listrik & Air',   sumber_dana: 'digital',       dibuat_pada: new Date().toISOString() },
      { id: 'txn_demo_5', tanggal: dStr(1),  jenis: 'pengeluaran', nominal: 120000,   kategori: 'Hiburan',           catatan: 'Nonton Bioskop',        sumber_dana: 'digital',       dibuat_pada: new Date().toISOString() },
      { id: 'txn_demo_6', tanggal: todayStr, jenis: 'pengeluaran', nominal: 48000,    kategori: 'Makanan & Minuman', catatan: 'Makan Siang & Kopi',    sumber_dana: 'cash',          dibuat_pada: new Date().toISOString() },
      { id: 'txn_demo_7', tanggal: todayStr, jenis: 'pengeluaran', nominal: 25000,    kategori: 'Transportasi',      catatan: 'Bensin Motor',          sumber_dana: 'cash',          dibuat_pada: new Date().toISOString() },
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

    // ---- Beranda & Theme & Language links ----
    document.getElementById('btn-refresh').addEventListener('click', () => syncData());
    document.getElementById('btn-theme-toggle')?.addEventListener('click', toggleTheme);
    document.getElementById('btn-setting-theme-toggle')?.addEventListener('click', toggleTheme);
    document.getElementById('btn-toggle-peek')?.addEventListener('click', toggleBalancePeek);

    document.querySelectorAll('#lang-quick-toggle .lang-quick-btn, #setting-lang-toggle .lang-quick-btn')
      .forEach((btn) => {
        btn.addEventListener('click', () => applyLanguage(btn.dataset.lang, true));
      });

    // ---- Statistik Month Switcher ----
    document.getElementById('btn-stat-prev-month')?.addEventListener('click', () => changeStatMonth(-1));
    document.getElementById('btn-stat-next-month')?.addEventListener('click', () => changeStatMonth(1));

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
    document.getElementById('btn-type-transfer')?.addEventListener('click', () => setActiveType('transfer'));
    document.getElementById('btn-src-digital')?.addEventListener('click', () => setTxnSource('digital'));
    document.getElementById('btn-src-cash')?.addEventListener('click', () => setTxnSource('cash'));
    document.getElementById('btn-tf-d2c')?.addEventListener('click', () => setTransferDir('digital->cash'));
    document.getElementById('btn-tf-c2d')?.addEventListener('click', () => setTransferDir('cash->digital'));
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
