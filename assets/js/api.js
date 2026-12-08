// ============================================================
// DOMPETKU — API Client
// Communicates with the Google Apps Script Web App
// ============================================================

const API = (() => {
  let _gasUrl = '';
  let _token  = '';

  const init = (url, token) => {
    _gasUrl = (url || '').trim();
    _token  = (token || '').trim();
  };

  /**
   * Make a request to GAS.
   * GET actions: append token + action as query params.
   * POST actions: send JSON body (GAS doPost reads postData.contents).
   * Note: GAS CORS only works with no-cors or via redirect — we use
   *       text/plain content-type to avoid preflight issues.
   */
  const request = async (action, body = null) => {
    if (!_gasUrl) throw new Error('URL Apps Script belum dikonfigurasi.');

    // Mock handler for Demo / Offline-first testing
    if (_gasUrl === 'demo') {
      if (action === 'getData') {
        return {
          transactions: Storage.getTransactions(),
          categories:   Storage.getCategories(),
          settings:     Storage.getSettings()
        };
      }
      if (action === 'addTransaction') {
        return { id: 'txn_' + Date.now(), dibuat_pada: new Date().toISOString() };
      }
      if (action === 'updateTransaction') return { updated: body?.id };
      if (action === 'deleteTransaction') return { deleted: body?.id };
      if (action === 'addCategory') return { id: 'cat_' + Date.now() };
      if (action === 'deleteCategory') return { deleted: body?.id };
      if (action === 'saveSettings') return { saved: true };
      if (action === 'setup') return { ready: true, message: 'Demo mode siap' };
      return {};
    }

    if (body) {
      // POST
      const payload = JSON.stringify({ action, token: _token, ...body });
      const res = await fetch(_gasUrl, {
        method: 'POST',
        body: payload,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Server error');
      return data.data;
    } else {
      // GET
      const url = new URL(_gasUrl);
      url.searchParams.set('action', action);
      if (_token) url.searchParams.set('token', _token);
      const res = await fetch(url.toString());
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Server error');
      return data.data;
    }
  };

  return {
    init,
    isConfigured: () => !!_gasUrl,

    // ---- Read ----
    getData:         ()    => request('getData'),
    getTransactions: ()    => request('getTransactions'),
    getCategories:   ()    => request('getCategories'),
    getSettings:     ()    => request('getSettings'),

    // ---- Transactions ----
    addTransaction:    (txn) => request('addTransaction',    txn),
    updateTransaction: (txn) => request('updateTransaction', txn),
    deleteTransaction: (id)  => request('deleteTransaction', { id }),

    // ---- Categories ----
    addCategory:    (cat) => request('addCategory',    cat),
    deleteCategory: (id)  => request('deleteCategory', { id }),

    // ---- Settings ----
    saveSettings: (settings) => request('saveSettings', { settings }),

    // ---- Setup (called once on first connect) ----
    setup: (token) => request('setup', { token }),
  };
})();
