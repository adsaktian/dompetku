// ============================================================
// DOMPETKU — Local Storage Manager
// Handles all persistence on the device (offline cache)
// ============================================================

const Storage = (() => {
  const PREFIX = 'dompetku_';

  const get = (key, fallback = null) => {
    try {
      const val = localStorage.getItem(PREFIX + key);
      return val !== null ? JSON.parse(val) : fallback;
    } catch {
      return fallback;
    }
  };

  const set = (key, val) => {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(val));
      return true;
    } catch {
      return false;
    }
  };

  const remove = (key) => localStorage.removeItem(PREFIX + key);

  const clear = () => {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  };

  // ---- Offline queue (actions to sync when back online) ----
  const addToQueue = (item) => {
    const q = get('queue', []);
    q.push({ ...item, _queuedAt: Date.now() });
    set('queue', q);
  };

  const clearQueue = () => set('queue', []);

  return {
    // Config (GAS URL + token)
    getConfig: ()       => get('config', {}),
    setConfig: (data)   => set('config', data),

    // Cached data
    getTransactions: () => get('transactions', []),
    setTransactions: (d) => set('transactions', d),

    getCategories: () => get('categories', []),
    setCategories: (d) => set('categories', d),

    getSettings: () => get('settings', {}),
    setSettings: (d) => set('settings', d),

    // Category Budgets / Jatah Kategori
    getBudgets: () => get('category_budgets', {}),
    setBudgets: (b) => set('category_budgets', b),

    // Pending Receipts / Daftar Tunggu Struk & Bukti Transfer
    getPendingReceipts: () => get('pending_receipts', []),
    setPendingReceipts: (r) => set('pending_receipts', r),

    // Pinned Categories in Beranda
    getPinnedCategories: () => get('pinned_categories', null),
    setPinnedCategories: (p) => set('pinned_categories', p),

    // Hide balance toggle
    getHideBalance: () => get('hide_balance', false),
    setHideBalance: (h) => set('hide_balance', h),

    // Theme ('light' | 'dark')
    getTheme: () => get('theme', 'light'),
    setTheme: (t) => set('theme', t),

    // Custom Homescreen Logo (base64 PNG data URL)
    getCustomIcon: () => get('custom_icon', null),
    setCustomIcon: (d) => set('custom_icon', d),

    // Split Balances (Cash vs Digital) & Initial Balances
    getBalances: () => get('saldo', null),
    setBalances: (b) => set('saldo', b),

    // Language ('id' | 'en')
    getLang: () => get('lang', 'id'),
    setLang: (l) => set('lang', l),

    // Offline sync queue
    getQueue:    () => get('queue', []),
    addToQueue,
    clearQueue,

    // Last sync timestamp
    getLastSync: () => get('last_sync', null),
    setLastSync: () => set('last_sync', Date.now()),

    // Reset
    clear,
    get,
    set,
    remove,
  };
})();
