// ============================================================
// DOMPETKU — UI Utilities
// Pure rendering helpers — no state mutations here
// ============================================================

const UI = (() => {

  // ---- Formatting ----

  const formatRupiah = (amount, short = false) => {
    const n = parseFloat(amount) || 0;
    if (short) {
      if (Math.abs(n) >= 1_000_000_000) return 'Rp ' + (n / 1_000_000_000).toFixed(1) + 'M';
      if (Math.abs(n) >= 1_000_000)     return 'Rp ' + (n / 1_000_000).toFixed(1) + 'jt';
      if (Math.abs(n) >= 1_000)         return 'Rp ' + (n / 1_000).toFixed(0) + 'rb';
    }
    return 'Rp\u202f' + Math.abs(n).toLocaleString('id-ID');
  };

  const formatDate = (dateStr, format = 'short') => {
    if (!dateStr) return '—';
    const d = new Date(dateStr.includes('T') ? dateStr : dateStr + 'T00:00:00');
    if (isNaN(d)) return dateStr;
    const loc = typeof I18N !== 'undefined' ? I18N.getLocale() : 'id-ID';
    if (format === 'short')  return d.toLocaleDateString(loc, { day: 'numeric', month: 'short' });
    if (format === 'full')   return d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    if (format === 'month')  return d.toLocaleDateString(loc, { month: 'long', year: 'numeric' });
    if (format === 'yymm')   return d.toLocaleDateString(loc, { month: 'short', year: 'numeric' });
    return dateStr;
  };

  // 'YYYY-MM-DD' for today in local time
  const today = () => {
    const d = new Date();
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0'),
    ].join('-');
  };

  // 'YYYY-MM' for the current month
  const currentMonth = () => today().slice(0, 7);

  // ---- Toast ----
  let _toastTimer;
  const toast = (msg, duration = 2800) => {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(() => el.classList.remove('show'), duration);
  };

  // ---- Transaction Item DOM Element ----
  const txnItem = (txn, categories, onClick) => {
    const isTransfer = txn.jenis === 'transfer';
    const isIncome   = txn.jenis === 'pemasukan';
    const cat        = categories.find((c) => c.nama === txn.kategori) || { nama: txn.kategori };
    const sign       = isTransfer ? '⇄ ' : (isIncome ? '+' : '−');
    const cls        = isTransfer ? 'transfer' : (isIncome ? 'income' : 'expense');

    const src = txn.sumber_dana || 'digital';
    let srcLabel = 'Digital';
    let srcCls   = 'digital';
    if (src === 'cash') {
      srcLabel = 'Cash';
      srcCls   = 'cash';
    } else if (src === 'digital->cash') {
      srcLabel = 'Digital → Cash';
      srcCls   = 'transfer';
    } else if (src === 'cash->digital') {
      srcLabel = 'Cash → Digital';
      srcCls   = 'transfer';
    }

    const titleText = isTransfer
      ? (txn.catatan || (typeof I18N !== 'undefined' ? I18N.t('pindah_saldo') : 'Pindah Saldo'))
      : (txn.catatan || cat.nama);
    const metaText = isTransfer
      ? `${srcLabel} · ${formatDate(txn.tanggal)}`
      : `${esc(cat.nama)} · ${formatDate(txn.tanggal)}`;

    const el = document.createElement('div');
    el.className = 'txn-item ' + cls;
    el.dataset.id = txn.id;
    el.innerHTML = `
      <div class="txn-info">
        <div class="txn-name">${esc(titleText)}</div>
        <div class="txn-meta">
          <span>${metaText}</span>
          <span class="src-badge ${srcCls}">${esc(srcLabel)}</span>
        </div>
      </div>
      <div class="txn-amount ${cls}">${sign}${formatRupiah(txn.nominal)}</div>
    `;
    if (onClick) el.addEventListener('click', () => onClick(txn));
    return el;
  };

  // ---- Group transactions by date ----
  const groupByDate = (transactions) => {
    const groups = {};
    transactions.forEach((txn) => {
      const key = txn.tanggal || 'unknown';
      if (!groups[key]) groups[key] = [];
      groups[key].push(txn);
    });
    return groups;
  };

  // ---- Category single-row horizontal items with "Lainnya" ----
  const renderCatGrid = (categories, selectedNama, onSelect, showAll = false, onShowAll = null) => {
    const INITIAL_COUNT = 3;
    const needsMore = !showAll && categories.length > INITIAL_COUNT;
    let visible = needsMore ? categories.slice(0, INITIAL_COUNT) : categories;

    // Ensure currently selected category is visible even if collapsed
    if (needsMore && selectedNama && !visible.some((c) => c.nama === selectedNama)) {
      const sel = categories.find((c) => c.nama === selectedNama);
      if (sel) visible = [sel, ...categories.slice(0, INITIAL_COUNT - 1)];
    }

    const items = visible.map((cat) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'cat-item' + (cat.nama === selectedNama ? ' selected' : '');
      el.dataset.id   = cat.id;
      el.dataset.nama = cat.nama;
      el.innerHTML = `<span class="cat-item-name">${esc(cat.nama)}</span>`;
      el.addEventListener('click', () => {
        document.querySelectorAll('#cat-grid .cat-item').forEach((c) => c.classList.remove('selected'));
        el.classList.add('selected');
        onSelect(cat);
      });
      return el;
    });

    if (needsMore && onShowAll) {
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'cat-item cat-more-btn';
      const label = typeof I18N !== 'undefined'
        ? I18N.t('lainnya', { n: categories.length - visible.length })
        : `Lainnya (${categories.length - visible.length}+)`;
      moreBtn.innerHTML = `<span class="cat-item-name">${esc(label)}</span>`;
      moreBtn.addEventListener('click', onShowAll);
      items.push(moreBtn);
    }

    return items;
  };

  // ---- Month <select> options ----
  const buildMonthOptions = (transactions, selectEl, currentVal) => {
    const months = new Set([currentMonth()]);
    transactions.forEach((t) => { if (t.tanggal) months.add(t.tanggal.slice(0, 7)); });

    const sorted = Array.from(months).sort().reverse();
    selectEl.innerHTML = sorted
      .map((m) => {
        const label = formatDate(m + '-01', 'yymm');
        return `<option value="${m}"${m === currentVal ? ' selected' : ''}>${label}</option>`;
      })
      .join('');
  };

  // ---- Modal helpers ----
  const openModal = (id) => document.getElementById(id)?.classList.add('open');
  const closeModal = (id) => document.getElementById(id)?.classList.remove('open');

  // ---- Escape HTML ----
  const esc = (str) => String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  // ---- Empty state element ----
  const emptyState = (icon, msg, sub = '') => {
    const el = document.createElement('div');
    el.className = 'empty-state';
    el.innerHTML = `<div>${esc(msg)}</div>${sub ? `<div class="text-muted">${esc(sub)}</div>` : ''}`;
    return el;
  };

  // ---- Loading element ----
  const loading = (msg = 'Memuat...') => {
    const el = document.createElement('div');
    el.className = 'loading';
    el.textContent = msg;
    return el;
  };

  return {
    formatRupiah, formatDate, today, currentMonth,
    toast, txnItem, groupByDate, renderCatGrid,
    buildMonthOptions, openModal, closeModal,
    emptyState, loading, esc,
  };
})();
