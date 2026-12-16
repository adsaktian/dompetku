// ============================================================
// DOMPETKU — Google Apps Script Backend
// 
// Cara deploy:
// 1. Di Google Sheets kamu, buka Extensions → Apps Script
// 2. Copy-paste semua kode ini, ganti yang ada
// 3. Klik Deploy → New deployment
// 4. Type: Web app | Execute as: Me | Who has access: Anyone
// 5. Copy URL-nya, masukkan ke app Dompetku
//
// Opsional: Set token keamanan di Project Settings → Script Properties
// Key: DOMPETKU_TOKEN | Value: (kata sandi pilihanmu)
// ============================================================

const SHEET_TRANSAKSI  = 'Transaksi';
const SHEET_KATEGORI   = 'Kategori';
const SHEET_PENGATURAN = 'Pengaturan';
const TOKEN_PROP_KEY   = 'DOMPETKU_TOKEN';

// ---- Response Helper ----
function respond(data) {
  var output = ContentService.createTextOutput(JSON.stringify(data));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}

// ---- Token Verification ----
function verifyToken(e, body) {
  var stored = PropertiesService.getScriptProperties().getProperty(TOKEN_PROP_KEY);
  if (!stored || stored === '') return true; // No token = open access
  var provided = (e && e.parameter && e.parameter.token)
    || (body && body.token)
    || '';
  return provided === stored;
}

// ---- Entry Points ----
function doGet(e) {
  return handleRequest(e, null);
}

function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) {}
  return handleRequest(e, body);
}

function handleRequest(e, body) {
  if (!verifyToken(e, body)) {
    return respond({ success: false, error: 'Unauthorized — periksa token kamu.' });
  }

  var action = (e && e.parameter && e.parameter.action)
    || (body && body.action)
    || '';

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheets(ss);

  try {
    var result;
    switch (action) {
      // ---- READ ----
      case 'getData':         result = getAllData(ss);             break;
      case 'getTransactions': result = getTransactions(ss);       break;
      case 'getCategories':   result = getCategories(ss);         break;
      case 'getSettings':     result = getSettings(ss);           break;

      // ---- WRITE ----
      case 'addTransaction':    result = addTransaction(ss, body);    break;
      case 'updateTransaction': result = updateTransaction(ss, body); break;
      case 'deleteTransaction': result = deleteTransaction(ss, body); break;
      case 'addCategory':       result = addCategory(ss, body);       break;
      case 'deleteCategory':    result = deleteCategory(ss, body);    break;
      case 'saveSettings':      result = saveSettings(ss, body);      break;
      case 'setup':             result = setup(ss, body);             break;

      default:
        result = { error: 'Aksi tidak dikenal: ' + action };
    }
    return respond({ success: true, data: result });
  } catch (err) {
    return respond({ success: false, error: err.toString() });
  }
}

// ============================================================
// SHEET INITIALIZATION
// ============================================================

function ensureSheets(ss) {
  var names = ss.getSheets().map(function (s) { return s.getName(); });

  // ---- Transaksi ----
  if (names.indexOf(SHEET_TRANSAKSI) === -1) {
    var ts = ss.insertSheet(SHEET_TRANSAKSI);
    ts.appendRow(['id', 'tanggal', 'jenis', 'nominal', 'kategori', 'catatan', 'dibuat_pada', 'sumber_dana']);
    ts.setFrozenRows(1);
    ts.setColumnWidth(1, 160);
    ts.setColumnWidth(7, 180);
    // Format header
    ts.getRange(1, 1, 1, 8)
      .setBackground('#222222')
      .setFontColor('#F6F6F3')
      .setFontWeight('bold');
  }

  // ---- Kategori ----
  if (names.indexOf(SHEET_KATEGORI) === -1) {
    var ks = ss.insertSheet(SHEET_KATEGORI);
    ks.appendRow(['id', 'nama', 'emoji', 'jenis', 'tipe']);
    ks.setFrozenRows(1);
    ks.getRange(1, 1, 1, 5)
      .setBackground('#222222')
      .setFontColor('#F6F6F3')
      .setFontWeight('bold');

    // Default categories
    var defaults = [
      ['cat_makanan',    'Makanan & Minuman', '🍜', 'pengeluaran', 'default'],
      ['cat_transport',  'Transportasi',       '🚗', 'pengeluaran', 'default'],
      ['cat_belanja',    'Belanja',             '🛒', 'pengeluaran', 'default'],
      ['cat_rumah',      'Rumah & Tagihan',     '🏠', 'pengeluaran', 'default'],
      ['cat_kesehatan',  'Kesehatan',           '💊', 'pengeluaran', 'default'],
      ['cat_hiburan',    'Hiburan',             '🎮', 'pengeluaran', 'default'],
      ['cat_pendidikan', 'Pendidikan',          '📚', 'pengeluaran', 'default'],
      ['cat_pakaian',    'Pakaian',             '👔', 'pengeluaran', 'default'],
      ['cat_gaji',       'Gaji',                '💰', 'pemasukan',   'default'],
      ['cat_bonus',      'Bonus & Lainnya',     '🎁', 'pemasukan',   'default'],
      ['cat_investasi',  'Investasi',           '📈', 'pemasukan',   'default'],
    ];
    defaults.forEach(function (row) { ks.appendRow(row); });
  }

  // ---- Pengaturan ----
  if (names.indexOf(SHEET_PENGATURAN) === -1) {
    var ps = ss.insertSheet(SHEET_PENGATURAN);
    ps.appendRow(['kunci', 'nilai']);
    ps.setFrozenRows(1);
    ps.getRange(1, 1, 1, 2)
      .setBackground('#222222')
      .setFontColor('#F6F6F3')
      .setFontWeight('bold');
    ps.appendRow(['nama_pengguna', '']);
    ps.appendRow(['tanggal_gaji',  '25']);
    ps.appendRow(['mata_uang',     'IDR']);
    ps.appendRow(['setup_done',    'false']);
  }
}

// ============================================================
// READ FUNCTIONS
// ============================================================

function getAllData(ss) {
  return {
    transactions: getTransactions(ss),
    categories:   getCategories(ss),
    settings:     getSettings(ss),
  };
}

function sheetToObjects(sheet) {
  var data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  var headers = data[0];
  return data.slice(1).map(function (row) {
    var obj = {};
    headers.forEach(function (h, i) { obj[h] = row[i]; });
    return obj;
  });
}

function getTransactions(ss) {
  var rows = sheetToObjects(ss.getSheetByName(SHEET_TRANSAKSI));
  // Newest first
  return rows
    .filter(function (r) { return r.id; })
    .sort(function (a, b) {
      return new Date(b.dibuat_pada || b.tanggal) - new Date(a.dibuat_pada || a.tanggal);
    });
}

function getCategories(ss) {
  return sheetToObjects(ss.getSheetByName(SHEET_KATEGORI))
    .filter(function (r) { return r.id; });
}

function getSettings(ss) {
  var rows = ss.getSheetByName(SHEET_PENGATURAN).getDataRange().getValues();
  var settings = {};
  rows.slice(1).forEach(function (row) {
    if (row[0]) settings[row[0]] = row[1];
  });
  return settings;
}

// ============================================================
// WRITE FUNCTIONS
// ============================================================

function addTransaction(ss, body) {
  var sheet = ss.getSheetByName(SHEET_TRANSAKSI);
  var id    = 'txn_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
  var now   = new Date().toISOString();
  var tz    = Session.getScriptTimeZone();

  sheet.appendRow([
    id,
    body.tanggal || Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'),
    body.jenis   || 'pengeluaran',
    parseFloat(body.nominal) || 0,
    body.kategori || '',
    body.catatan  || '',
    now,
    body.sumber_dana || 'digital',
  ]);

  return { id: id, dibuat_pada: now };
}

function updateTransaction(ss, body) {
  var sheet = ss.getSheetByName(SHEET_TRANSAKSI);
  var data  = sheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(body.id)) {
      sheet.getRange(i + 1, 2).setValue(body.tanggal  || data[i][1]);
      sheet.getRange(i + 1, 3).setValue(body.jenis    || data[i][2]);
      sheet.getRange(i + 1, 4).setValue(parseFloat(body.nominal) || data[i][3]);
      sheet.getRange(i + 1, 5).setValue(body.kategori || data[i][4]);
      sheet.getRange(i + 1, 6).setValue(body.catatan  !== undefined ? body.catatan : data[i][5]);
      if (body.sumber_dana !== undefined) {
        sheet.getRange(i + 1, 8).setValue(body.sumber_dana);
      }
      return { updated: body.id };
    }
  }
  return { error: 'Transaksi tidak ditemukan: ' + body.id };
}

function deleteTransaction(ss, body) {
  var sheet = ss.getSheetByName(SHEET_TRANSAKSI);
  var data  = sheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(body.id)) {
      sheet.deleteRow(i + 1);
      return { deleted: body.id };
    }
  }
  return { error: 'Transaksi tidak ditemukan: ' + body.id };
}

function addCategory(ss, body) {
  var sheet = ss.getSheetByName(SHEET_KATEGORI);
  var id    = 'cat_' + Date.now();

  sheet.appendRow([
    id,
    body.nama   || 'Lainnya',
    body.emoji  || '📌',
    body.jenis  || 'pengeluaran',
    'custom',
  ]);

  return { id: id };
}

function deleteCategory(ss, body) {
  var sheet = ss.getSheetByName(SHEET_KATEGORI);
  var data  = sheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(body.id)) {
      if (data[i][4] !== 'custom') {
        return { error: 'Kategori default tidak bisa dihapus.' };
      }
      sheet.deleteRow(i + 1);
      return { deleted: body.id };
    }
  }
  return { error: 'Kategori tidak ditemukan.' };
}

function saveSettings(ss, body) {
  var sheet    = ss.getSheetByName(SHEET_PENGATURAN);
  var data     = sheet.getDataRange().getValues();
  var settings = body.settings || {};

  Object.keys(settings).forEach(function (key) {
    var found = false;
    for (var i = 1; i < data.length; i++) {
      if (data[i][0] === key) {
        sheet.getRange(i + 1, 2).setValue(settings[key]);
        data[i][1] = settings[key]; // keep local copy in sync
        found = true;
        break;
      }
    }
    if (!found) {
      sheet.appendRow([key, settings[key]]);
      data.push([key, settings[key]]);
    }
  });

  return { saved: true };
}

function setup(ss, body) {
  ensureSheets(ss);

  if (body && body.token) {
    PropertiesService.getScriptProperties()
      .setProperty(TOKEN_PROP_KEY, body.token);
  }

  return { ready: true, message: 'Dompetku siap!' };
}

// ---- Utility: run this manually in the editor to log the web app URL ----
function printWebAppUrl() {
  Logger.log('Web App URL: ' + ScriptApp.getService().getUrl());
}
