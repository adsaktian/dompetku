// ============================================================
// DOMPETKU — OCR & Receipt Parser
// Extracts amounts, merchants, dates, and items from receipts
// and bank transfer proofs using client-side Tesseract.js & regex heuristics.
// 100% Free & runs entirely on the user's device.
// ============================================================

const ReceiptOCR = (() => {

  /**
   * Resize image to max dimensions to keep memory low and OCR fast on iPhone
   */
  const prepareImageCanvas = (imageSource) => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const MAX_DIM = 1200;
        let w = img.width;
        let h = img.height;

        if (w > MAX_DIM || h > MAX_DIM) {
          if (w > h) {
            h = Math.round((h * MAX_DIM) / w);
            w = MAX_DIM;
          } else {
            w = Math.round((w * MAX_DIM) / h);
            h = MAX_DIM;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas);
      };
      img.onerror = reject;
      img.src = typeof imageSource === 'string' ? imageSource : URL.createObjectURL(imageSource);
    });
  };

  /**
   * Convert image file or blob to base64 Data URL for persistent thumbnail storage
   */
  const fileToDataUrl = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  /**
   * Parse extracted OCR text to detect nominal, merchant, date, and category
   */
  const parseReceiptText = (rawText, categories = []) => {
    const text = String(rawText || '');
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

    let detectedNominal = 0;
    let detectedMerchant = '';
    let detectedDate = '';
    let detectedCategory = 'Belanja';

    // 1. Detect Nominal (Total / Transfer amount)
    // Priority 1: Patterns with Total, Jumlah, Nominal, Transfer, Bayar
    const totalPatterns = [
      /(?:total(?:\s+bayar|\s+belanja|\s+akhir|\s+tagihan|\s+transaksi)?|grand\s+total|jumlah(?:\s+transfer|\s+bayar)?|nominal|sebesar|rp\.?)\s*[:=]?\s*(?:rp\.?\s*)?([0-9]{1,3}(?:[.,][0-9]{3})*(?:[.,][0-9]{2})?)/i,
      /(?:berhasil(?:\s+transfer)?|transfer\s+ke|transfer\s+berhasil)\s*[:=]?\s*(?:rp\.?\s*)?([0-9]{1,3}(?:[.,][0-9]{3})*(?:[.,][0-9]{2})?)/i,
      /(?:subtotal|sub\s+total|tagihan|dibayar|tunai|cash)\s*[:=]?\s*(?:rp\.?\s*)?([0-9]{1,3}(?:[.,][0-9]{3})*(?:[.,][0-9]{2})?)/i,
    ];

    for (const pat of totalPatterns) {
      const match = text.match(pat);
      if (match && match[1]) {
        const cleaned = cleanNumber(match[1]);
        if (cleaned >= 100) {
          detectedNominal = cleaned;
          break;
        }
      }
    }

    // Priority 2: Standalone currency numbers (e.g. "Rp 45.000" or "Rp. 150.000")
    if (!detectedNominal) {
      const rpMatches = [...text.matchAll(/(?:rp\.?\s*)([0-9]{1,3}(?:[.,][0-9]{3})+)/gi)];
      const numbers = rpMatches
        .map((m) => cleanNumber(m[1]))
        .filter((n) => n >= 500 && n < 100_000_000_000);
      if (numbers.length > 0) {
        // Receipts usually have Total as the highest or second highest number
        detectedNominal = Math.max(...numbers);
      }
    }

    // Priority 3: Any comma/dot formatted large number
    if (!detectedNominal) {
      const allNumbers = [...text.matchAll(/\b([0-9]{1,3}(?:[.,][0-9]{3})+)\b/g)]
        .map((m) => cleanNumber(m[1]))
        .filter((n) => n >= 1000 && n <= 50_000_000);
      if (allNumbers.length > 0) {
        detectedNominal = Math.max(...allNumbers);
      }
    }

    // 2. Detect Merchant / Bank / Penerima / Note
    const knownMerchants = [
      { name: 'Indomaret', cat: 'Belanja' },
      { name: 'Alfamart', cat: 'Belanja' },
      { name: 'Alfamidi', cat: 'Belanja' },
      { name: 'Superindo', cat: 'Belanja' },
      { name: 'Hypermart', cat: 'Belanja' },
      { name: 'Transmart', cat: 'Belanja' },
      { name: 'Tokopedia', cat: 'Belanja' },
      { name: 'Shopee', cat: 'Belanja' },
      { name: 'TikTok Shop', cat: 'Belanja' },
      { name: 'Starbucks', cat: 'Makanan & Minuman' },
      { name: 'Kopi Kenangan', cat: 'Makanan & Minuman' },
      { name: 'Janji Jiwa', cat: 'Makanan & Minuman' },
      { name: 'Mixue', cat: 'Makanan & Minuman' },
      { name: 'Point Coffee', cat: 'Makanan & Minuman' },
      { name: 'Gofood', cat: 'Makanan & Minuman' },
      { name: 'GrabFood', cat: 'Makanan & Minuman' },
      { name: 'ShopeeFood', cat: 'Makanan & Minuman' },
      { name: 'Pertamina / SPBU', cat: 'Transportasi' },
      { name: 'Shell', cat: 'Transportasi' },
      { name: 'Gojek', cat: 'Transportasi' },
      { name: 'Grab', cat: 'Transportasi' },
      { name: 'Maxim', cat: 'Transportasi' },
      { name: 'KAI Access / Kereta', cat: 'Transportasi' },
      { name: 'PLN / Listrik', cat: 'Rumah & Tagihan' },
      { name: 'PDAM / Air', cat: 'Rumah & Tagihan' },
      { name: 'Indihome / Telkom', cat: 'Rumah & Tagihan' },
      { name: 'Biznet', cat: 'Rumah & Tagihan' },
      { name: 'BPJS', cat: 'Rumah & Tagihan' },
      { name: 'Apotek K-24', cat: 'Kesehatan' },
      { name: 'Kimia Farma', cat: 'Kesehatan' },
      { name: 'Guardian', cat: 'Kesehatan' },
      { name: 'Watsons', cat: 'Kesehatan' },
      { name: 'XXI / Cinema', cat: 'Hiburan' },
      { name: 'CGV', cat: 'Hiburan' },
      { name: 'Steam', cat: 'Hiburan' },
      { name: 'Google Play', cat: 'Hiburan' },
      // Banks / E-wallets
      { name: 'Transfer BCA', cat: 'Rumah & Tagihan' },
      { name: 'Transfer Mandiri (Livin)', cat: 'Rumah & Tagihan' },
      { name: 'Transfer BRI (BRImo)', cat: 'Rumah & Tagihan' },
      { name: 'Transfer BNI', cat: 'Rumah & Tagihan' },
      { name: 'Transfer BSI', cat: 'Rumah & Tagihan' },
      { name: 'GoPay / QRIS', cat: 'Makanan & Minuman' },
      { name: 'OVO', cat: 'Makanan & Minuman' },
      { name: 'DANA', cat: 'Makanan & Minuman' },
      { name: 'ShopeePay', cat: 'Belanja' },
    ];

    const lowerText = text.toLowerCase();
    for (const m of knownMerchants) {
      if (lowerText.includes(m.name.toLowerCase().replace(/ \/ .*/, ''))) {
        detectedMerchant = m.name;
        detectedCategory = m.cat;
        break;
      }
    }

    // If transfer recipient detected: "Transfer ke [Name]"
    const tfMatch = text.match(/(?:transfer\s+ke|penerima|ke\s+rekening|tujuan)\s*[:=]?\s*([A-Za-z0-9\s]{3,30})/i);
    if (tfMatch && tfMatch[1]) {
      const recipient = tfMatch[1].trim().split(/\r?\n/)[0];
      if (!detectedMerchant) {
        detectedMerchant = 'Transfer ke ' + recipient;
      } else {
        detectedMerchant += ` (${recipient})`;
      }
    }

    // Default note if merchant still empty: pick first meaningful line
    if (!detectedMerchant && lines.length > 0) {
      const firstLine = lines.find((l) => l.length >= 3 && l.length <= 40 && !/^(struk|nota|receipt|selamat|terima)/i.test(l));
      detectedMerchant = firstLine || 'Struk Belanja';
    }

    // 3. Detect Date
    const datePatterns = [
      /\b([0-3]?[0-9][\/\-.][0-1]?[0-9][\/\-.](?:20)?[2-3][0-9])\b/,
      /\b([0-3]?[0-9]\s+(?:Jan|Feb|Mar|Apr|Mei|Jun|Jul|Agu|Sep|Okt|Nov|Des)[a-z]*\s+(?:20)?[2-3][0-9])\b/i
    ];

    for (const dPat of datePatterns) {
      const dMatch = text.match(dPat);
      if (dMatch && dMatch[1]) {
        detectedDate = parseDateString(dMatch[1]);
        if (detectedDate) break;
      }
    }

    if (!detectedDate) {
      // Default to today
      const d = new Date();
      detectedDate = [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, '0'),
        String(d.getDate()).padStart(2, '0')
      ].join('-');
    }

    // Ensure detected category exists in available categories
    const matchingCat = categories.find((c) => c.nama.toLowerCase() === detectedCategory.toLowerCase());
    if (matchingCat) {
      detectedCategory = matchingCat.nama;
    } else {
      const firstExp = categories.find((c) => c.jenis === 'pengeluaran');
      if (firstExp) detectedCategory = firstExp.nama;
    }

    return {
      nominal:  detectedNominal,
      catatan:  detectedMerchant || 'Struk Pembayaran',
      tanggal:  detectedDate,
      kategori: detectedCategory,
      rawText:  text,
    };
  };

  /**
   * Helper: Parse Indonesian number formats like '25.000', '1.500.000,00', '25,000'
   */
  const cleanNumber = (numStr) => {
    if (!numStr) return 0;
    let s = String(numStr).trim();
    // If format is like 1.500.000,00 (Indonesian with decimal comma)
    if (s.includes('.') && s.includes(',')) {
      if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
        s = s.replace(/\./g, '').replace(',', '.');
      } else {
        s = s.replace(/,/g, '');
      }
    } else if (s.includes('.')) {
      // Could be thousands separator '25.000' or float '25.5'
      const parts = s.split('.');
      if (parts[parts.length - 1].length === 3) {
        s = s.replace(/\./g, '');
      }
    } else if (s.includes(',')) {
      const parts = s.split(',');
      if (parts[parts.length - 1].length === 3) {
        s = s.replace(/,/g, '');
      } else {
        s = s.replace(',', '.');
      }
    }
    const val = parseFloat(s);
    return isNaN(val) ? 0 : Math.round(val);
  };

  /**
   * Helper: Parse date strings into YYYY-MM-DD
   */
  const parseDateString = (dateStr) => {
    try {
      const s = dateStr.replace(/[\/\.]/g, '-');
      const parts = s.split('-');
      if (parts.length === 3) {
        let day = parseInt(parts[0], 10);
        let month = parseInt(parts[1], 10);
        let year = parseInt(parts[2], 10);
        if (year < 100) year += 2000;
        if (day > 0 && day <= 31 && month > 0 && month <= 12 && year >= 2020) {
          return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        }
      }
    } catch {}
    return null;
  };

  /**
   * Run OCR on image via Tesseract.js (if available) or fallback to basic parser
   */
  const scanImage = async (imageSource, categories = [], onProgress = null) => {
    const canvas = await prepareImageCanvas(imageSource);
    let rawText = '';

    if (window.Tesseract) {
      if (onProgress) onProgress(10, 'Memuat model teks OCR…');
      try {
        const worker = await window.Tesseract.createWorker(['ind', 'eng'], 1, {
          logger: (m) => {
            if (m.status === 'recognizing text' && onProgress) {
              const pct = Math.round(m.progress * 80) + 15;
              onProgress(pct, `Memindai teks struk… (${pct}%)`);
            }
          }
        });

        const ret = await worker.recognize(canvas);
        rawText = ret.data.text || '';
        await worker.terminate();
      } catch (err) {
        console.warn('Tesseract OCR error, falling back:', err);
      }
    }

    if (onProgress) onProgress(100, 'Selesai menganalisis!');
    const parsed = parseReceiptText(rawText, categories);

    return {
      ...parsed,
      canvas,
    };
  };

  return {
    scanImage,
    prepareImageCanvas,
    fileToDataUrl,
    parseReceiptText,
  };
})();
