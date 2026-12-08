# 👛 Dompetku

> **Tahu berapa yang aman kamu pakai hari ini.**
> Aplikasi pencatatan keuangan pribadi — gratis, privat, data milikmu sendiri.

---

## ✨ Fitur

- 📷 **Scan Struk & Bukti Transfer (OCR Otomatis)** — Ambil foto struk belanja atau screenshot bukti transfer bank (BCA, Mandiri, BRI, GoPay, QRIS, dll). Nilai total, nama toko/penerima, dan tanggal akan terbaca otomatis!
- 📤 **Share Langsung dari Foto (Web Share Target)** — Selesai transfer? Langsung tekan tombol *Share* pada foto bukti transfer di HP dan pilih **Dompetku**!
- 📥 **Daftar Tunggu (Review Inbox)** — Foto struk dan bukti transfer tidak langsung masuk catatan resmi, melainkan masuk ke **Daftar Tunggu** terlebih dahulu untuk kamu periksa ulang, sesuaikan nominal/kategori, lalu disetujui.
- 👁️ **Sensor / Sembunyikan Total Saldo (Mata Privasi)** — Di bagian atas layar terdapat ringkasan sisa saldo keseluruhan yang bisa di-hide menjadi `Rp ••••••••` dengan satu ketukan tombol mata agar aman dari intipan orang di sebelahmu.
- 📌 **Kategori Beranda Bisa di-Custom** — Bebas memilih kategori apa saja yang ingin ditampilkan di kartu jatah Beranda (bisa dipin/unpin sesuai kebutuhan).
- 💕 **Akses Bersama Pasangan (Link & QR Code 1-Tap)** — Ingin mencatat keuangan bersama pasangan? Cukup salin **Link Pasangan** atau perlihatkan **QR Code** di menu Pengaturan. Begitu dibuka di iPhone pasanganmu, aplikasi langsung tersambung ke database Google Sheets yang sama secara instan!
- 📊 **Jatah Fleksibel (Hari / Minggu / Bulan)** — Hitung otomatis berapa uang yang aman kamu belanjakan berdasarkan sisa hari gajian.
- 🏷️ **Jatah Tiap Kategori** — Tentukan batas anggaran untuk setiap kategori (default & custom), dengan kalkulasi otomatis ke harian, mingguan, atau bulanan.
- 📈 **Status & Progress Bar Kategori** — Pantau sisa jatah, pemakaian, dan status batas pengeluaran secara visual (hijau aman, kuning waspada, merah lewat batas).
- 💰 **Pemasukan & Pengeluaran** — Catat transaksi cepat dengan input nominal besar, pilihan kategori, dan catatan.
- 🎨 **Desain Paper Mono (Light Mode)** — Estetika kertas bersih (`#F6F6F3`), font monospace rapi, dan solid offset shadow retro.
- 📋 **Riwayat & Filter** — Filter per bulan, lihat rincian pengeluaran per hari.
- 📊 **Ringkasan & Breakdown** — Grafik pemakaian per kategori dan statistik keuangan bulanan.
- 📱 **PWA (iPhone iOS 16+)** — Simpan ke Home Screen via Safari, berjalan layaknya aplikasi native tanpa App Store.
- 📊 **Integrasi Google Sheets** — Data otomatis tersinkron ke spreadsheet milikmu sendiri secara privat dan gratis.
- ⚡ **Offline-Ready & Demo Mode** — Bisa langsung dicoba tanpa Google Sheets dulu, dan tetap bisa mencatat saat tanpa internet.

---

## 🛠️ Setup (10–15 menit, sekali saja)

### Langkah 1 — Siapkan Google Sheets

1. Buka [Google Sheets](https://sheets.google.com) → buat spreadsheet baru
2. Beri nama: **Dompetku**

### Langkah 2 — Deploy Google Apps Script

1. Di spreadsheet, klik menu **Extensions → Apps Script**
2. Hapus semua kode yang ada
3. Copy-paste semua isi file [`gas/Code.gs`](gas/Code.gs) ke editor
4. Klik **Save** (ikon disket atau Ctrl+S)
5. Klik **Deploy → New deployment**
6. Konfigurasi deployment:
   - **Type**: Web app
   - **Description**: Dompetku API
   - **Execute as**: Me *(akun Google kamu)*
   - **Who has access**: Anyone
7. Klik **Deploy**, izinkan akses jika diminta
8. **Copy URL** yang muncul (bentuknya: `https://script.google.com/macros/s/.../exec`)

> **Opsional tapi direkomendasikan:** Set token keamanan di **Project Settings → Script Properties**
> - Key: `DOMPETKU_TOKEN`
> - Value: kata sandi pilihanmu (bebas)

### Langkah 3 — Host Aplikasi

#### Opsi A: GitHub Pages (paling mudah, gratis)
```bash
# 1. Buat repo baru di GitHub (misal: dompetku)
# 2. Upload semua file (kecuali folder gas/)
# 3. Settings → Pages → Source: main branch
# URL app: https://username.github.io/dompetku
```

#### Opsi B: Vercel (gratis, lebih cepat)
```bash
npm install -g vercel
vercel  # ikuti instruksi, otomatis deploy
```

#### Opsi C: Localhost (untuk testing)
```bash
# Python
python -m http.server 8080

# Node.js
npx serve .

# Buka: http://localhost:8080
```

### Langkah 4 — Install di iPhone iOS 16

1. Buka URL app di **Safari** (harus Safari, bukan Chrome)
2. Tap tombol **Share** (kotak dengan panah ke atas)
3. Pilih **"Add to Home Screen"**
4. Beri nama **Dompetku** → Tap **Add**
5. App akan muncul di home screen seperti app native! ✅

### Langkah 5 — Konfigurasi Pertama Kali

1. Buka app Dompetku
2. Ikuti 3 langkah setup yang muncul
3. Masukkan **URL Apps Script** dari Langkah 2
4. Masukkan token (jika sudah diset)
5. Isi nama dan tanggal gajian
6. Klik **Mulai Dompetku** 🎉

---

## 📁 Struktur Project

```
dompetku/
├── index.html              ← App utama (SPA)
├── manifest.json           ← PWA manifest
├── service-worker.js       ← Offline support
├── assets/
│   ├── css/
│   │   └── style.css       ← Design system (Paper Mono aesthetic)
│   ├── js/
│   │   ├── storage.js      ← LocalStorage manager
│   │   ├── api.js          ← Google Apps Script client
│   │   ├── ui.js           ← UI helpers & rendering
│   │   └── app.js          ← Main app logic
│   └── icons/
│       ├── icon-192.png    ← PWA icon (buat sendiri atau pakai generator)
│       └── icon-512.png    ← PWA icon large
└── gas/
    └── Code.gs             ← Google Apps Script backend
```

---

## 🎨 Ikon App

Kamu perlu membuat ikon untuk PWA. Gunakan salah satu:
- [PWA Icon Generator](https://www.pwabuilder.com/imageGenerator) — upload gambar, download icon-192.png & icon-512.png
- [favicon.io](https://favicon.io/emoji-favicons/) — pilih emoji 👛, download semua ukuran

Simpan di folder `assets/icons/`.

---

## 🗂️ Struktur Google Sheets

Setelah setup, 3 sheet akan otomatis terbuat:

| Sheet | Fungsi |
|---|---|
| **Transaksi** | Semua transaksi (bisa dilihat, filter, grafik di Sheets) |
| **Kategori** | Kategori default + custom |
| **Pengaturan** | Nama, tanggal gajian, dll. |

---

## 📱 Kategori Default

| Emoji | Nama | Jenis |
|---|---|---|
| 🍜 | Makanan & Minuman | Pengeluaran |
| 🚗 | Transportasi | Pengeluaran |
| 🛒 | Belanja | Pengeluaran |
| 🏠 | Rumah & Tagihan | Pengeluaran |
| 💊 | Kesehatan | Pengeluaran |
| 🎮 | Hiburan | Pengeluaran |
| 📚 | Pendidikan | Pengeluaran |
| 👔 | Pakaian | Pengeluaran |
| 💰 | Gaji | Pemasukan |
| 🎁 | Bonus & Lainnya | Pemasukan |
| 📈 | Investasi | Pemasukan |

---

## 💡 Tips

- **Offline**: Transaksi yang dicatat saat offline akan otomatis tersinkron saat internet kembali.
- **Backup**: Data ada di Google Sheets kamu — aman dan bisa diexport kapan saja.
- **Analisis lebih dalam**: Buka Google Sheets, tambahkan grafik atau pivot table dari data transaksi.
- **Tanggal gajian**: Bisa diubah kapan saja di halaman Pengaturan.

---

## 🔒 Privasi

- Data **hanya tersimpan di Google Sheets milikmu** sendiri.
- Tidak ada server pihak ketiga yang menyimpan data keuanganmu.
- Token keamanan (opsional) mencegah orang lain mengakses API kamu.

---

## 🧰 Stack Teknologi

| Komponen | Teknologi | Biaya |
|---|---|---|
| Frontend | Vanilla HTML/CSS/JS (PWA) | Gratis |
| Font | Paper Mono (open source) | Gratis |
| Backend | Google Apps Script | Gratis |
| Database | Google Sheets | Gratis |
| Hosting | GitHub Pages / Vercel | Gratis |
| Offline | Service Worker + LocalStorage | Gratis |

**Total biaya: Rp 0** 🎉

---

## 📄 Lisensi

MIT License — bebas digunakan, dimodifikasi, dan didistribusikan.

---

*Dibuat dengan ❤️ · Terinspirasi dari WLLT-e & Paper Mono*
