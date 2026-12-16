// ============================================================
// DOMPETKU — Centralized Internationalization (i18n)
// Supports Indonesian ('id') and English ('en')
// ============================================================

const I18N = (() => {
  let _lang = 'id';

  const dict = {
    id: {
      // Greeting & Common
      hello: 'Halo',
      hello_name: 'Halo, {name}',
      loading: 'Memuat...',
      offline_banner: 'Mode offline — data akan disinkron saat online',
      save: 'Simpan',
      saving: 'Menyimpan…',
      edit: 'Edit',
      delete: 'Hapus',
      close: 'Tutup',
      cancel: 'Batal',
      optional: '(opsional)',
      active: 'Aktif',
      inactive: 'Nonaktif',
      never: 'Belum pernah',

      // Bottom Nav
      nav_beranda: 'Beranda',
      nav_statistik: 'Statistik',
      nav_atur: 'Atur',

      // Beranda — Balance Card (Cash vs Digital)
      total_saldo: 'TOTAL SALDO',
      hide_btn: 'Sembunyikan',
      show_btn: 'Tampilkan',
      cash_label: 'CASH',
      digital_label: 'DIGITAL',
      from_initial: 'dari {amount}',
      balance_ratio: '{pct}% • {used} / {initial}',
      balance_ratio_all_safe: '0% terpakai • {remaining} / {initial}',

      // Beranda — Jatah Hero & Saldo Strip
      tf_hari: 'Hari',
      tf_minggu: 'Minggu',
      tf_bulan: 'Bulan',
      jatah_hari_ini: 'Jatah Hari Ini',
      jatah_minggu_ini: 'Jatah Minggu Ini',
      jatah_bulan_ini: 'Jatah Bulan Ini',
      payday_today: 'Hari ini gajian',
      days_to_payday: '{days} hari lagi menuju tanggal {date}',
      week_estimate: 'Estimasi 7 hari · {days} hari lagi ke gajian',
      cycle_remaining: 'Sisa dana aman siklus gajian ini',
      masuk: 'Masuk',
      keluar: 'Keluar',
      sisa: 'Sisa',

      // Beranda — Category Budgets
      cat_budget_hari: 'Jatah Tiap Kategori (Hari)',
      cat_budget_minggu: 'Jatah Tiap Kategori (Minggu)',
      cat_budget_bulan: 'Jatah Tiap Kategori (Bulan)',
      atur_jatah: 'Atur Jatah',
      no_expense_cats: 'Belum ada kategori pengeluaran.',
      no_pinned_cats: 'Tidak ada kategori yang dipilih untuk tampil. Tap "Atur Jatah" untuk mengatur kategori Beranda.',
      remaining_prefix: 'Sisa: {amount}',
      over_prefix: 'Lebih {amount}',
      set_budget_cta: '+ Atur Jatah',
      budget_prefix: 'Jatah: {amount}',
      not_limited: 'Belum dibatasi',
      spent_prefix: 'Terpakai: {amount}',

      // Modal Transaksi
      catat_transaksi: 'Catat Transaksi',
      edit_transaksi: 'Edit Transaksi',
      foto_struk_btn: 'Foto Struk / Bukti Transfer (Masuk Daftar Tunggu)',
      pengeluaran: 'Pengeluaran',
      pemasukan: 'Pemasukan',
      pindah_saldo: 'Pindah Saldo',
      sumber_dana: 'Sumber Dana',
      source_cash: 'Cash',
      source_digital: 'Digital',
      arah_transfer: 'Arah Pindah Saldo',
      tf_digital_to_cash: 'Tarik Tunai (Digital → Cash)',
      tf_cash_to_digital: 'Setor Tunai (Cash → Digital)',
      nominal: 'Nominal',
      kategori: 'Kategori',
      lainnya: 'Lainnya ({n}+)',
      catatan: 'Catatan',
      catatan_placeholder: 'Tambahkan catatan…',
      tanggal: 'Tanggal',
      hapus_transaksi: 'Hapus Transaksi',

      // Modal Detail
      detail_title: 'Detail',
      jenis_label: 'Jenis',
      edit_transaksi_btn: 'Edit Transaksi',

      // Statistik & Kalender Aktivitas
      statistik_title: 'Statistik',
      daftar_tunggu: 'Daftar Tunggu',
      daftar_tunggu_title: 'Daftar Tunggu Struk & TF',
      ada_bukti_menunggu: 'Ada bukti pembayaran menunggu review',
      periksa_btn: 'Periksa →',
      stat_summary_meta: '{txns} transaksi • {cats} kategori',
      selisih_bersih: 'Selisih Bersih',
      rata_harian: 'Rata-rata harian: {amount}',
      proporsi_kategori: 'Proporsi Pengeluaran Kategori',
      no_expense_month: 'Tidak ada pengeluaran bulan ini.',
      kalender_aktivitas: 'Kalender Aktivitas',
      cal_less: 'Tipis',
      cal_more: 'Padat',
      rincian_tanggal: 'Rincian {date}',
      rincian_bulan_ini: 'Aktivitas Bulan Ini',
      no_txn_day: 'Tidak ada transaksi pada tanggal ini.',
      no_txn_month: 'Tidak ada transaksi di bulan ini.',

      // Daftar Tunggu Modal
      pending_desc: 'Belum dicatat resmi. Periksa ulang sebelum disetujui.',
      tambah_btn: '+ Tambah',
      pending_empty_title: 'Daftar Tunggu Kosong',
      pending_empty_sub: 'Tidak ada struk atau bukti transfer yang menunggu review.',
      pending_no_amount: 'Nominal belum terdeteksi',
      pending_approve: '✓ Catat Transaksi',
      pending_delete: 'Hapus',

      // Budget Modal
      budget_modal_title: 'Atur Jatah Kategori',
      budget_modal_desc: 'Tentukan jatah/anggaran untuk tiap kategori. Nilai otomatis dikonversi ke jatah harian, mingguan, dan bulanan.',
      pilih_kategori: 'Pilih Kategori',
      basis_periode: 'Basis Periode Input',
      per_hari: 'Per Hari',
      per_minggu: 'Per Minggu',
      per_bulan: 'Per Bulan',
      nominal_harian: 'Nominal Jatah (Harian)',
      nominal_mingguan: 'Nominal Jatah (Mingguan)',
      nominal_bulanan: 'Nominal Jatah (Bulanan)',
      simpan_jatah: 'Simpan Jatah',
      hapus_jatah_cat: 'Hapus Jatah Kategori Ini',
      jatah_aktif: 'Jatah yang Sudah Aktif',
      no_active_budget: 'Belum ada jatah kategori yang diatur.',
      cat_tampil_beranda: 'Kategori Tampil di Beranda',
      cat_tampil_desc: 'Centang kategori yang ingin kamu tampilkan di Beranda:',

      // Pengaturan
      pengaturan_title: 'Pengaturan',
      profil: 'Profil',
      nama: 'Nama',
      tanggal_gaji: 'Tanggal Gajian',
      gaji_hint: 'Tiap tanggal berapa kamu gajian?',
      simpan_profil: 'Simpan Profil',
      tampilan: 'Tampilan',
      mode_malam: 'Mode Malam',
      bahasa_label: 'Bahasa / Language',
      logo_homescreen: 'Logo Homescreen',
      logo_desc: 'Pilih monogram atau upload gambar sendiri untuk ikon aplikasi.',
      pilih_gambar: 'Pilih Gambar / Foto',
      reset_default: 'Reset Default',
      logo_hint: 'Setelah mengganti logo, buka di Safari lalu pilih Share → Add to Home Screen ulang agar ikon di layar utama iPhone terbarui.',
      jatah_anggaran: 'Jatah & Anggaran',
      atur_jatah_btn: 'Atur Jatah Tiap Kategori',
      akses_pasangan: 'Akses Bersama Pasangan (Keluarga)',
      sinkron_pasangan: 'Sinkronkan dengan Pasangan',
      pasangan_desc: 'Bagikan link atau tunjukkan QR code ke pasangan. iPhone pasangan akan otomatis terhubung ke database spreadsheet yang sama.',
      salin_link: 'Salin Link',
      qr_code: 'QR Code',
      kategori_custom: 'Kategori Custom',
      no_custom_cat: 'Belum ada kategori custom.',
      tambah_kategori: '+ Tambah Kategori',
      koneksi: 'Koneksi',
      status_label: 'Status',
      status_demo: 'Mode Demo (Lokal)',
      status_connected: 'Terhubung ke Google Sheets',
      status_offline: 'Offline',
      status_unconfigured: 'Belum dikonfigurasi',
      terakhir_sinkron: 'Terakhir sinkron',
      url_apps_script: 'URL Apps Script',
      ubah: 'Ubah',
      sinkron_sekarang: 'Sinkron Sekarang',
      reset_data_lokal: 'Reset Data Lokal',

      // Category Modal
      kategori_baru: 'Kategori Baru',
      nama_kategori: 'Nama Kategori',
      simpan_kategori: 'Simpan Kategori',

      // Setup Screen
      setup_subtitle: 'Tahu berapa yang aman kamu pakai hari ini.<br>Data tersimpan di Google Sheets milikmu — gratis, privat, milikmu sepenuhnya.',
      setup_step1: 'Buka <strong>Google Sheets</strong> dan buat spreadsheet baru. Beri nama <strong>Dompetku</strong>.',
      setup_step2: 'Klik menu <strong>Extensions → Apps Script</strong>. Copy-paste semua isi file <code>gas/Code.gs</code> ke editor, lalu simpan.',
      setup_step3: 'Klik <strong>Deploy → New deployment</strong>. Pilih type: <strong>Web app</strong>, Execute as: <strong>Me</strong>, Who has access: <strong>Anyone</strong>. Klik Deploy, lalu copy URL-nya.',
      setup_next: 'Lanjut, Masukkan URL →',
      setup_demo: 'Coba Demo (Tanpa Sheets Dulu)',
      setup_url_label: 'URL Google Apps Script',
      setup_token_label: 'Token Keamanan',
      setup_start: 'Mulai Dompetku →',
      setup_back: '← Kembali',

      // OCR & QR Modals
      ocr_title: 'Memindai Struk…',
      ocr_desc: 'Membaca total transaksi & bukti transfer',
      pair_qr_desc: 'Buka kamera iPhone pasanganmu dan arahkan ke QR code ini untuk menghubungkan langsung:',
      salin_link_pasangan: 'Salin Link Pasangan',
      foto_struk_title: 'Foto Struk / Bukti Transfer',

      // Toasts & Confirms
      toast_paired: 'Terhubung dengan pasangan! Data kini tersinkron bersama',
      toast_invalid_amount: 'Masukkan nominal yang valid',
      toast_pick_cat: 'Pilih kategori dulu',
      toast_txn_updated: 'Transaksi diperbarui',
      toast_txn_saved: 'Transaksi tersimpan',
      toast_save_failed: 'Gagal menyimpan: {err}',
      toast_txn_deleted: 'Transaksi dihapus',
      toast_delete_failed: 'Gagal menghapus',
      toast_cat_deleted: 'Kategori dihapus',
      toast_cat_added: 'Kategori ditambahkan',
      toast_enter_cat_name: 'Masukkan nama kategori',
      toast_budget_saved: 'Jatah untuk {cat} berhasil disimpan',
      toast_budget_deleted: 'Jatah {cat} dihapus',
      toast_settings_saved: 'Pengaturan disimpan',
      toast_syncing: 'Menyinkron…',
      toast_synced: 'Data diperbarui',
      toast_sync_failed: 'Sinkron gagal: {err}',
      toast_pending_added: 'Struk masuk ke Daftar Tunggu! Tap untuk cek ulang',
      toast_pair_copied: 'Link pasangan berhasil disalin!',
      toast_logo_updated: 'Logo diperbarui. Add to Home Screen ulang di Safari untuk menerapkan',
      toast_logo_reset: 'Logo dikembalikan ke default',
      toast_demo_active: 'Mode Demo aktif! Coba tambah atau edit transaksi',
      confirm_delete_txn: 'Hapus transaksi ini?',
      confirm_delete_cat: 'Hapus kategori ini?',
      confirm_delete_budget: 'Hapus jatah/anggaran untuk kategori "{cat}"?',
      confirm_delete_pending: 'Hapus struk ini dari daftar tunggu?',
      confirm_change_url: 'Ubah URL Apps Script? Koneksi saat ini akan diatur ulang.',
      confirm_reset_local: 'Reset semua data lokal?\nData di Google Sheets TIDAK akan terhapus.',
    },

    en: {
      // Greeting & Common
      hello: 'Hello',
      hello_name: 'Hello, {name}',
      loading: 'Loading...',
      offline_banner: 'Offline mode — data will sync when back online',
      save: 'Save',
      saving: 'Saving…',
      edit: 'Edit',
      delete: 'Delete',
      close: 'Close',
      cancel: 'Cancel',
      optional: '(optional)',
      active: 'On',
      inactive: 'Off',
      never: 'Never',

      // Bottom Nav
      nav_beranda: 'Home',
      nav_statistik: 'Stats',
      nav_atur: 'Settings',

      // Beranda — Balance Card (Cash vs Digital)
      total_saldo: 'TOTAL BALANCE',
      hide_btn: 'Hide',
      show_btn: 'Show',
      cash_label: 'CASH',
      digital_label: 'DIGITAL',
      from_initial: 'of {amount}',
      balance_ratio: '{pct}% • {used} / {initial}',
      balance_ratio_all_safe: '0% spent • {remaining} / {initial}',

      // Beranda — Jatah Hero & Saldo Strip
      tf_hari: 'Day',
      tf_minggu: 'Week',
      tf_bulan: 'Month',
      jatah_hari_ini: 'Safe to Spend Today',
      jatah_minggu_ini: 'Safe This Week',
      jatah_bulan_ini: 'Safe This Month',
      payday_today: 'Payday today',
      days_to_payday: '{days} days left until payday ({date})',
      week_estimate: '7-day estimate · {days} days to payday',
      cycle_remaining: 'Remaining safe funds this pay cycle',
      masuk: 'Income',
      keluar: 'Expense',
      sisa: 'Remaining',

      // Beranda — Category Budgets
      cat_budget_hari: 'Category Allowances (Day)',
      cat_budget_minggu: 'Category Allowances (Week)',
      cat_budget_bulan: 'Category Allowances (Month)',
      atur_jatah: 'Set Budget',
      no_expense_cats: 'No expense categories yet.',
      no_pinned_cats: 'No categories selected to display. Tap "Set Budget" to customize Home categories.',
      remaining_prefix: 'Left: {amount}',
      over_prefix: 'Over {amount}',
      set_budget_cta: '+ Set Budget',
      budget_prefix: 'Limit: {amount}',
      not_limited: 'No limit set',
      spent_prefix: 'Spent: {amount}',

      // Modal Transaksi
      catat_transaksi: 'Add Transaction',
      edit_transaksi: 'Edit Transaction',
      foto_struk_btn: 'Scan Receipt / Transfer Proof (Goes to Inbox)',
      pengeluaran: 'Expense',
      pemasukan: 'Income',
      pindah_saldo: 'Transfer',
      sumber_dana: 'Funding Source',
      source_cash: 'Cash',
      source_digital: 'Digital',
      arah_transfer: 'Transfer Direction',
      tf_digital_to_cash: 'Cash Withdrawal (Digital → Cash)',
      tf_cash_to_digital: 'Cash Deposit (Cash → Digital)',
      nominal: 'Amount',
      kategori: 'Category',
      lainnya: 'More ({n}+)',
      catatan: 'Note',
      catatan_placeholder: 'Add a note…',
      tanggal: 'Date',
      hapus_transaksi: 'Delete Transaction',

      // Modal Detail
      detail_title: 'Details',
      jenis_label: 'Type',
      edit_transaksi_btn: 'Edit Transaction',

      // Statistik & Kalender Aktivitas
      statistik_title: 'Statistics',
      daftar_tunggu: 'Pending Inbox',
      daftar_tunggu_title: 'Pending Receipts & Transfers',
      ada_bukti_menunggu: 'Payment proofs waiting for review',
      periksa_btn: 'Review →',
      stat_summary_meta: '{txns} transactions • {cats} categories',
      selisih_bersih: 'Net Balance',
      rata_harian: 'Daily average: {amount}',
      proporsi_kategori: 'Expense Breakdown by Category',
      no_expense_month: 'No expenses this month.',
      kalender_aktivitas: 'Activity Calendar',
      cal_less: 'Low',
      cal_more: 'High',
      rincian_tanggal: 'Details for {date}',
      rincian_bulan_ini: 'Monthly Activity',
      no_txn_day: 'No transactions on this date.',
      no_txn_month: 'No transactions this month.',

      // Daftar Tunggu Modal
      pending_desc: 'Not recorded yet. Review details before approving.',
      tambah_btn: '+ Add',
      pending_empty_title: 'Pending Inbox Empty',
      pending_empty_sub: 'No receipts or transfer proofs waiting for review.',
      pending_no_amount: 'Amount not detected',
      pending_approve: '✓ Record Transaction',
      pending_delete: 'Delete',

      // Budget Modal
      budget_modal_title: 'Set Category Budgets',
      budget_modal_desc: 'Set spending limits per category. Values auto-convert into daily, weekly, and monthly allowances.',
      pilih_kategori: 'Select Category',
      basis_periode: 'Input Period Basis',
      per_hari: 'Per Day',
      per_minggu: 'Per Week',
      per_bulan: 'Per Month',
      nominal_harian: 'Budget Amount (Daily)',
      nominal_mingguan: 'Budget Amount (Weekly)',
      nominal_bulanan: 'Budget Amount (Monthly)',
      simpan_jatah: 'Save Budget',
      hapus_jatah_cat: 'Remove Category Budget',
      jatah_aktif: 'Active Budgets',
      no_active_budget: 'No category budgets set yet.',
      cat_tampil_beranda: 'Categories Shown on Home',
      cat_tampil_desc: 'Check categories you want to display on Home:',

      // Pengaturan
      pengaturan_title: 'Settings',
      profil: 'Profile',
      nama: 'Name',
      tanggal_gaji: 'Payday Date',
      gaji_hint: 'Which day of the month do you get paid?',
      simpan_profil: 'Save Profile',
      tampilan: 'Appearance',
      mode_malam: 'Dark Mode',
      bahasa_label: 'Language / Bahasa',
      logo_homescreen: 'Homescreen Icon',
      logo_desc: 'Choose a monogram or upload your own image for the app icon.',
      pilih_gambar: 'Choose Image / Photo',
      reset_default: 'Reset Default',
      logo_hint: 'After changing the icon, open in Safari and tap Share → Add to Home Screen again to update your iPhone home screen icon.',
      jatah_anggaran: 'Budgets & Limits',
      atur_jatah_btn: 'Set Category Budgets',
      akses_pasangan: 'Partner / Family Sharing',
      sinkron_pasangan: 'Sync with Partner',
      pasangan_desc: 'Share the link or QR code with your partner. Their iPhone will automatically connect to the same spreadsheet database.',
      salin_link: 'Copy Link',
      qr_code: 'QR Code',
      kategori_custom: 'Custom Categories',
      no_custom_cat: 'No custom categories yet.',
      tambah_kategori: '+ Add Category',
      koneksi: 'Connection',
      status_label: 'Status',
      status_demo: 'Demo Mode (Local)',
      status_connected: 'Connected to Google Sheets',
      status_offline: 'Offline',
      status_unconfigured: 'Not configured',
      terakhir_sinkron: 'Last synced',
      url_apps_script: 'Apps Script URL',
      ubah: 'Change',
      sinkron_sekarang: 'Sync Now',
      reset_data_lokal: 'Reset Local Data',

      // Category Modal
      kategori_baru: 'New Category',
      nama_kategori: 'Category Name',
      simpan_kategori: 'Save Category',

      // Setup Screen
      setup_subtitle: 'Know how much is safe to spend today.<br>Data is stored in your own Google Sheets — free, private, fully yours.',
      setup_step1: 'Open <strong>Google Sheets</strong> and create a new spreadsheet named <strong>Dompetku</strong>.',
      setup_step2: 'Click <strong>Extensions → Apps Script</strong>. Copy-paste the contents of <code>gas/Code.gs</code> into the editor, then save.',
      setup_step3: 'Click <strong>Deploy → New deployment</strong>. Select Type: <strong>Web app</strong>, Execute as: <strong>Me</strong>, Who has access: <strong>Anyone</strong>. Deploy and copy the URL.',
      setup_next: 'Next, Enter URL →',
      setup_demo: 'Try Demo (Without Sheets First)',
      setup_url_label: 'Google Apps Script URL',
      setup_token_label: 'Security Token',
      setup_start: 'Start Dompetku →',
      setup_back: '← Back',

      // OCR & QR Modals
      ocr_title: 'Scanning Receipt…',
      ocr_desc: 'Reading transaction total & transfer proof',
      pair_qr_desc: 'Open your partner\'s iPhone camera and point it at this QR code to connect instantly:',
      salin_link_pasangan: 'Copy Partner Link',
      foto_struk_title: 'Receipt / Transfer Proof Photo',

      // Toasts & Confirms
      toast_paired: 'Connected with partner! Data is now synced together',
      toast_invalid_amount: 'Enter a valid amount',
      toast_pick_cat: 'Please select a category first',
      toast_txn_updated: 'Transaction updated',
      toast_txn_saved: 'Transaction saved',
      toast_save_failed: 'Failed to save: {err}',
      toast_txn_deleted: 'Transaction deleted',
      toast_delete_failed: 'Failed to delete',
      toast_cat_deleted: 'Category deleted',
      toast_cat_added: 'Category added',
      toast_enter_cat_name: 'Enter a category name',
      toast_budget_saved: 'Budget for {cat} saved',
      toast_budget_deleted: 'Budget for {cat} removed',
      toast_settings_saved: 'Settings saved',
      toast_syncing: 'Syncing…',
      toast_synced: 'Data updated',
      toast_sync_failed: 'Sync failed: {err}',
      toast_pending_added: 'Receipt added to Pending Inbox! Tap to review',
      toast_pair_copied: 'Partner link copied!',
      toast_logo_updated: 'Icon updated. Re-add to Home Screen in Safari to apply',
      toast_logo_reset: 'Icon restored to default',
      toast_demo_active: 'Demo Mode active! Try adding or editing a transaction',
      confirm_delete_txn: 'Delete this transaction?',
      confirm_delete_cat: 'Delete this category?',
      confirm_delete_budget: 'Remove budget for "{cat}"?',
      confirm_delete_pending: 'Remove this receipt from pending inbox?',
      confirm_change_url: 'Change Apps Script URL? Current connection will be reset.',
      confirm_reset_local: 'Reset all local data?\nData in Google Sheets will NOT be deleted.',
    }
  };

  const setLang = (lang) => {
    _lang = lang === 'en' ? 'en' : 'id';
    document.documentElement.setAttribute('lang', _lang);
  };

  const getLang = () => _lang;

  const getLocale = () => (_lang === 'en' ? 'en-US' : 'id-ID');

  const t = (key, params = {}) => {
    const table = dict[_lang] || dict.id;
    let str = table[key] !== undefined ? table[key] : (dict.id[key] !== undefined ? dict.id[key] : key);
    Object.keys(params).forEach((k) => {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), params[k]);
    });
    return str;
  };

  const translateDOM = () => {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      el.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      el.innerHTML = t(key);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      el.setAttribute('placeholder', t(key));
    });
  };

  return { setLang, getLang, getLocale, t, translateDOM };
})();
