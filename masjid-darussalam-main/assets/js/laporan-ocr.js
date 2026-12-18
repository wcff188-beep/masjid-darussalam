// =========================================================================
// IMPOR LAPORAN KEUANGAN DARI PDF / FOTO  ->  TABEL TRANSAKSI
// - PDF berisi teks  : dibaca langsung dengan pdf.js (paling akurat)
// - PDF hasil scan / foto : dibaca dengan OCR (Tesseract.js, bahasa Indonesia)
// - Hasil bacaan diurai menjadi baris: tanggal, jenis, kategori, uraian, nominal
// Semua berjalan di browser pengurus; file tidak dikirim ke server pihak lain
// selain mengunduh pustaka (pdf.js & tesseract.js) dari CDN.
// =========================================================================
(function (root) {
  const PDFJS_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  const PDFJS_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const TESSERACT_URL = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";

  const BULAN = {
    jan: 1, januari: 1, feb: 2, februari: 2, mar: 3, maret: 3, apr: 4, april: 4, mei: 5,
    jun: 6, juni: 6, jul: 7, juli: 7, agu: 8, agt: 8, agustus: 8, sep: 9, sept: 9, september: 9,
    okt: 10, oktober: 10, nov: 11, november: 11, des: 12, desember: 12
  };
  const BLN_RE = "jan\\w*|feb\\w*|mar\\w*|apr\\w*|mei|jun\\w*|jul\\w*|agu\\w*|agt|sep\\w*|okt\\w*|nov\\w*|des\\w*";

  // ---------------------------------------------------------------- util
  function pad(n) { return String(n).padStart(2, "0"); }

  function isoValid(y, m, d) {
    y = Number(y); m = Number(m); d = Number(d);
    if (y < 100) y += 2000;
    if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return "";
    return `${y}-${pad(m)}-${pad(d)}`;
  }

  function cariTanggal(line) {
    let m = line.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
    if (m) { const iso = isoValid(m[1], m[2], m[3]); if (iso) return { iso, teks: m[0] }; }
    m = line.match(/\b(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{2,4})\b/);
    if (m) { const iso = isoValid(m[3], m[2], m[1]); if (iso) return { iso, teks: m[0] }; }
    m = line.match(new RegExp("\\b(\\d{1,2})\\s+(" + BLN_RE + ")\\.?\\s+(\\d{2,4})\\b", "i"));
    if (m) {
      const bln = BULAN[m[2].toLowerCase()] || BULAN[m[2].toLowerCase().slice(0, 3)];
      const iso = bln ? isoValid(m[3], bln, m[1]) : "";
      if (iso) return { iso, teks: m[0] };
    }
    return null;
  }

  function cariPeriode(teks) {
    const m = teks.match(new RegExp("\\b(" + BLN_RE + ")\\s+(20\\d{2})\\b", "i"));
    if (!m) return "";
    const bln = BULAN[m[1].toLowerCase()] || BULAN[m[1].toLowerCase().slice(0, 3)];
    return bln ? `${m[2]}-${pad(bln)}-01` : "";
  }

  // Perbaiki salah baca OCR yang umum pada angka (O->0, l/I->1 di dalam angka)
  function rapikanAngkaOCR(s) {
    return s
      .replace(/(?<=\d)[Oo](?=[\d.,])/g, "0")
      .replace(/(?<=[\d.,])[Oo](?=\d)/g, "0")
      .replace(/(?<=\d)[lI](?=[\d.,])/g, "1")
      .replace(/(?<=[.,])[lI](?=\d)/g, "1");
  }

  const AMT_RE = /(?:rp\.?\s*)?[(\-]?\s*\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?\)?|(?:rp\.?\s*)?\d{4,}(?:[.,]\d{1,2})?/gi;

  function parseNominal(tok) {
    const adaRp = /rp/i.test(tok);
    const neg = /^\s*(?:rp\.?\s*)?[(\-]/i.test(tok) || /\)\s*$/.test(tok);
    let s = tok.replace(/rp\.?/i, "").replace(/[()\s\-]/g, "");
    s = s.replace(/[.,]\d{1,2}$/, (mm, off, all) => (/^\d{4,}[.,]\d{1,2}$/.test(all) || /[.,]\d{3}[.,]\d{1,2}$/.test(all) ? "" : mm));
    const polos = !/[.,]/.test(s);
    const angka = Number(s.replace(/[^\d]/g, ""));
    if (!angka) return null;
    if (!adaRp && polos && angka >= 1990 && angka <= 2100) return null; // kemungkinan tahun
    return { nilai: angka, neg };
  }

  const MASUK_RE = /\b(penerimaan|pemasukan|masuk|infaq|infak|sedekah|shodaqoh|donasi|sumbangan|kotak\s*amal|zakat|wakaf|hibah)\b/i;
  const KELUAR_RE = /\b(pengeluaran|keluar|bayar|pembayaran|beli|pembelian|belanja|listrik|pln|pdam|air|honor|gaji|insentif|operasional|biaya|perbaikan|perawatan|kebersihan|konsumsi|transport|santunan|cat|alat|atk|sewa|renovasi)\b/i;
  const LEWAT_RE = /\b(total|jumlah|sub\s*total|subtotal|saldo|grand\s*total|mengetahui|bendahara|ketua|sekretaris|disetujui|dibuat)\b/i;

  const KATEGORI = [
    [/infaq|infak|kotak\s*amal|jum'?at/i, "Infaq"],
    [/zakat/i, "Zakat"],
    [/wakaf/i, "Wakaf"],
    [/sedekah|shodaqoh|donasi|sumbangan|hibah/i, "Donasi"],
    [/listrik|pln|pdam|\bair\b|internet|wifi|operasional/i, "Operasional"],
    [/\b(honor|gaji|insentif|marbot|imam|muadzin|muazin|ustadz|ustaz)\b/i, "Honor"],
    [/kebersihan|perawatan|perbaikan|\bcat\b|renovasi|bangun|pembangunan|sewa/i, "Perawatan & Pembangunan"],
    [/kajian|kegiatan|konsumsi|acara|santunan|yatim|sosial/i, "Kegiatan & Sosial"]
  ];

  function tebakKategori(teks) {
    for (const [re, nama] of KATEGORI) if (re.test(teks)) return nama;
    return "Umum";
  }

  function bersihkanUraian(line, tglTeks, amtTokens) {
    let s = line;
    if (tglTeks) s = s.replace(tglTeks, " ");
    amtTokens.forEach((t) => { s = s.replace(t, " "); });
    s = s.replace(/\bRp\.?/gi, " ")
      .replace(/[|¦_\t]+/g, " ")
      .replace(/^\s*\d{1,3}\s*[.)]\s+/, " ")
      .replace(/^\s*\d{1,3}\s{2,}/, " ")
      .replace(/\s{2,}/g, " ")
      .replace(/^[\s\-:–.,;]+|[\s\-:–.,;]+$/g, "")
      .trim();
    return s.slice(0, 140);
  }

  // ------------------------------------------------------------ pengurai
  // Mengubah teks hasil baca menjadi baris transaksi + ringkasan saldo akhir (Kas & Dana Yatim).
  function uraiLaporan(teks, opsi) {
    const o = Object.assign({ jenisBawaan: "pemasukan" }, opsi || {});
    const periode = cariPeriode(teks);
    const hariIni = new Date().toISOString().slice(0, 10);
    const barisList = rapikanAngkaOCR(String(teks || "")).split(/\r?\n/);
    const hasil = [];
    const ringkasanSaldo = {
      saldoKasLalu: null,
      saldoKasAkhir: null,
      danaYatim: null
    };
    let jenisBagian = "";
    let tglTerakhir = "";

    for (let i = 0; i < barisList.length; i++) {
      const line = barisList[i].replace(/\u00a0/g, " ").trim();
      if (line.length < 3) continue;

      const tgl = cariTanggal(line);
      const lineTanpaTgl = tgl ? line.replace(tgl.teks, " ") : line;

      const amtTokens = [];
      const angka = [];
      let mm;
      AMT_RE.lastIndex = 0;
      while ((mm = AMT_RE.exec(lineTanpaTgl)) !== null) {
        const p = parseNominal(mm[0]);
        if (p) { amtTokens.push(mm[0]); angka.push(p); }
      }

      const cariNominalTerdekat = () => {
        if (angka.length) return angka[angka.length - 1].nilai;
        for (let j = 1; j <= 5 && i + j < barisList.length; j++) {
          const nextLine = barisList[i + j].trim();
          AMT_RE.lastIndex = 0;
          const mNext = AMT_RE.exec(nextLine);
          if (mNext) {
            const pNext = parseNominal(mNext[0]);
            if (pNext && pNext.nilai >= 1000) return pNext.nilai;
          }
        }
        return null;
      };

      if (/saldo\s*kas\s*(minggu\s*lalu|awal|sebelumnya)/i.test(line)) {
        const val = cariNominalTerdekat();
        if (val !== null) ringkasanSaldo.saldoKasLalu = val;
        continue;
      }
      if (/saldo\s*kas\s*(jum'?at\s*ini|akhir|saat\s*ini)/i.test(line)) {
        const val = cariNominalTerdekat();
        if (val !== null) ringkasanSaldo.saldoKasAkhir = val;
        continue;
      }
      if (/dana\s*yatim/i.test(line)) {
        const val = cariNominalTerdekat();
        if (val !== null) ringkasanSaldo.danaYatim = val;
        continue;
      }

      // Baris judul bagian (tanpa nominal): "A. PENERIMAAN", "PENGELUARAN"
      if (!angka.length) {
        if (/\b(penerimaan|pemasukan|kas\s*masuk|pendapatan)\b/i.test(line) && line.length < 60) jenisBagian = "pemasukan";
        else if (/\b(pengeluaran|kas\s*keluar|belanja|biaya)\b/i.test(line) && line.length < 60) jenisBagian = "pengeluaran";
        if (tgl) tglTerakhir = tgl.iso;
        continue;
      }

      if (LEWAT_RE.test(line)) continue; // total / saldo / tanda tangan dilewati

      if (tgl) tglTerakhir = tgl.iso;

      // Pilih nominal: bila ada 3+ angka, angka terakhir dianggap saldo berjalan
      let pakai = angka;
      if (angka.length >= 3) pakai = angka.slice(0, angka.length - 1);
      const pilih = pakai[0];
      const periksa = [];
      if (angka.length >= 2) periksa.push("lebih dari satu angka, pastikan nominalnya benar");
      if (!tgl) periksa.push("tanggal tidak terbaca");

      const uraian = bersihkanUraian(line, tgl ? tgl.teks : "", amtTokens) || "Transaksi";

      let jenis;
      if (pilih.neg) jenis = "pengeluaran";
      else if (jenisBagian) jenis = jenisBagian;
      else {
        const k = KELUAR_RE.test(uraian), m = MASUK_RE.test(uraian);
        if (k && !m) jenis = "pengeluaran";
        else if (m && !k) jenis = "pemasukan";
        else { jenis = o.jenisBawaan; periksa.push("jenis ditebak, mohon dicek"); }
      }

      hasil.push({
        tanggal: tgl ? tgl.iso : (tglTerakhir || periode || hariIni),
        jenis,
        kategori: tebakKategori(uraian),
        uraian,
        nominal: pilih.nilai,
        periksa: periksa.join("; ")
      });
    }

    if (ringkasanSaldo.saldoKasLalu !== null && ringkasanSaldo.saldoKasAkhir === null) {
      const msk = hasil.filter((x) => x.jenis === "pemasukan").reduce((a, b) => a + b.nominal, 0);
      const klr = hasil.filter((x) => x.jenis === "pengeluaran").reduce((a, b) => a + b.nominal, 0);
      ringkasanSaldo.saldoKasAkhir = ringkasanSaldo.saldoKasLalu + msk - klr;
    }

    hasil.ringkasanSaldo = ringkasanSaldo;
    return hasil;
  }

  // ------------------------------------------------------- pemuat pustaka
  const _dimuat = {};
  function muatSkrip(url) {
    if (_dimuat[url]) return _dimuat[url];
    _dimuat[url] = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = url;
      s.onload = () => res();
      s.onerror = () => { delete _dimuat[url]; rej(new Error("Gagal memuat pustaka dari internet: " + url)); };
      document.head.appendChild(s);
    });
    return _dimuat[url];
  }

  // -------------------------------------------------- gambar -> kanvas OCR
  function siapkanKanvas(sumber, lebarAsli, tinggiAsli) {
    const target = Math.min(3000, Math.max(1800, lebarAsli));
    const skala = target / lebarAsli;
    const c = document.createElement("canvas");
    c.width = Math.round(lebarAsli * skala);
    c.height = Math.round(tinggiAsli * skala);
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(sumber, 0, 0, c.width, c.height);
    // abu-abu + regangan kontras sederhana agar teks lebih jelas
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    let min = 255, max = 0;
    for (let i = 0; i < d.length; i += 4) {
      const g = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0;
      d[i] = d[i + 1] = d[i + 2] = g;
      if (g < min) min = g; if (g > max) max = g;
    }
    const rentang = Math.max(1, max - min);
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.max(0, Math.min(255, ((d[i] - min) * 255) / rentang));
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  function muatGambarFile(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const im = new Image();
      im.onload = () => { res({ im, url }); };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Foto tidak bisa dibuka.")); };
      im.src = url;
    });
  }

  async function buatWorkerOCR(onProgress) {
    await muatSkrip(TESSERACT_URL);
    const logger = (m) => {
      if (m && m.status === "recognizing text" && onProgress) onProgress("Membaca tulisan pada gambar...", m.progress);
      else if (m && m.status && onProgress && m.status.indexOf("loading") === 0) onProgress("Menyiapkan mesin baca (pertama kali agak lama)...", m.progress || 0);
    };
    let worker;
    try {
      worker = await root.Tesseract.createWorker("ind+eng", 1, { logger });
    } catch (e) {
      worker = await root.Tesseract.createWorker("eng", 1, { logger });
    }
    await worker.setParameters({ tessedit_pageseg_mode: "6", preserve_interword_spaces: "1" });
    return worker;
  }

  // ------------------------------------------------------- PDF -> teks
  async function teksDariPdfTextLayer(pdf, maxHal) {
    const out = [];
    for (let p = 1; p <= Math.min(pdf.numPages, maxHal); p++) {
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      const baris = [];
      tc.items.forEach((it) => {
        if (!it.str || !it.str.trim()) return;
        const y = it.transform[5], x = it.transform[4];
        let b = baris.find((r) => Math.abs(r.y - y) <= 3);
        if (!b) { b = { y, items: [] }; baris.push(b); }
        b.items.push({ x, w: it.width || 0, s: it.str });
      });
      baris.sort((a, b) => b.y - a.y);
      baris.forEach((b) => {
        b.items.sort((a, c) => a.x - c.x);
        let line = "", akhir = null;
        b.items.forEach((it) => {
          if (akhir !== null) {
            const gap = it.x - akhir;
            line += gap > 12 ? "   " : (gap > 1.5 ? " " : "");
          }
          line += it.s;
          akhir = it.x + it.w;
        });
        out.push(line);
      });
      out.push("");
    }
    return out.join("\n");
  }

  // ------------------------------------------------------- API utama
  // Mengembalikan { teks, metode }  (metode: "teks-pdf" | "ocr")
  async function bacaFileLaporan(file, onProgress) {
    const lapor = onProgress || function () {};
    const ukuranMB = file.size / 1048576;
    if (ukuranMB > 25) throw new Error("Ukuran file terlalu besar (maksimal 25 MB).");
    const nama = (file.name || "").toLowerCase();
    const isPdf = file.type === "application/pdf" || nama.endsWith(".pdf");

    if (!isPdf) {
      lapor("Membuka foto...", 0.02);
      const { im, url } = await muatGambarFile(file);
      try {
        const kanvas = siapkanKanvas(im, im.naturalWidth, im.naturalHeight);
        const worker = await buatWorkerOCR(lapor);
        try {
          const { data } = await worker.recognize(kanvas);
          return { teks: data.text || "", metode: "ocr" };
        } finally { await worker.terminate(); }
      } finally { URL.revokeObjectURL(url); }
    }

    lapor("Membuka PDF...", 0.02);
    await muatSkrip(PDFJS_URL);
    root.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
    const data = await file.arrayBuffer();
    const pdf = await root.pdfjsLib.getDocument({ data }).promise;
    const MAX_HAL = 12;

    lapor("Membaca teks PDF...", 0.1);
    const teksLangsung = await teksDariPdfTextLayer(pdf, MAX_HAL);
    if ((teksLangsung.match(/\d/g) || []).length >= 15) {
      return { teks: teksLangsung, metode: "teks-pdf" };
    }

    // PDF hasil scan: render tiap halaman lalu OCR
    const worker = await buatWorkerOCR(lapor);
    try {
      const potongan = [];
      const jml = Math.min(pdf.numPages, MAX_HAL);
      for (let p = 1; p <= jml; p++) {
        lapor(`Membaca halaman ${p} dari ${jml}...`, (p - 1) / jml);
        const page = await pdf.getPage(p);
        const vp1 = page.getViewport({ scale: 1 });
        const skala = Math.min(3, Math.max(1.5, 2000 / vp1.width));
        const vp = page.getViewport({ scale: skala });
        const c = document.createElement("canvas");
        c.width = vp.width; c.height = vp.height;
        await page.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
        const k = siapkanKanvas(c, c.width, c.height);
        const { data: hasil } = await worker.recognize(k);
        potongan.push(hasil.text || "");
      }
      return { teks: potongan.join("\n"), metode: "ocr" };
    } finally { await worker.terminate(); }
  }

  root.LaporanOCR = { bacaFileLaporan, uraiLaporan, tebakKategori };
  if (typeof module !== "undefined" && module.exports) module.exports = root.LaporanOCR;
})(typeof window !== "undefined" ? window : globalThis);
