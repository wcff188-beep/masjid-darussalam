/**
 * Backend Google Apps Script untuk Portal Masjid Darussalam Al-Amin
 * Menyimpan seluruh data (Tema, Profil, Berita, Agenda, Galeri, Keuangan, Logs) ke Google Spreadsheet.
 */

const SHEET_NAMES = ["Config", "Berita", "Agenda", "Galeri", "Keuangan", "Logs"];

function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  const schemas = {
    Config: ["key", "value_json"],
    Berita: ["id", "judul", "ringkasan", "isi", "gambar", "status", "tanggal"],
    Agenda: ["id", "nama_kegiatan", "deskripsi", "tanggal", "lokasi", "info_terbaru", "status"],
    Galeri: ["id", "judul", "keterangan", "gambar", "status", "tanggal"],
    Keuangan: ["id", "jenis", "tanggal", "kategori", "nominal", "uraian", "lampiran_url", "lampiran_nama", "lampiran_tipe", "status"],
    Logs: ["id", "aksi", "modul", "detail", "waktu", "pengguna"]
  };

  Object.keys(schemas).forEach(name => {
    let sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(schemas[name]);
      sheet.getRange(1, 1, 1, schemas[name].length).setFontWeight("bold");
    }
  });
}

function doGet(e) {
  try {
    setupSheets();
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const result = {
      ok: true,
      tema: null,
      profil: null,
      berita: readSheetRows(ss.getSheetByName("Berita")),
      agenda: readSheetRows(ss.getSheetByName("Agenda")).map(row => ({
        ...row,
        info_terbaru: row.info_terbaru === true || row.info_terbaru === "TRUE" || row.info_terbaru === "true" || row.info_terbaru === 1 || row.info_terbaru === "1"
      })),
      galeri: readSheetRows(ss.getSheetByName("Galeri")),
      keuangan: readSheetRows(ss.getSheetByName("Keuangan")).map(row => ({
        ...row,
        nominal: Number(row.nominal || 0)
      })),
      logs: readSheetRows(ss.getSheetByName("Logs"))
    };

    const configRows = readSheetRows(ss.getSheetByName("Config"));
    configRows.forEach(r => {
      if (r.key === "tema" && r.value_json) {
        try { result.tema = JSON.parse(r.value_json); } catch (_) {}
      }
      if (r.key === "profil" && r.value_json) {
        try { result.profil = JSON.parse(r.value_json); } catch (_) {}
      }
    });

    return jsonResponse(result);
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function doPost(e) {
  try {
    setupSheets();
    const body = JSON.parse(e.postData.contents || "{}");
    const action = body.action || "sync_all";
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === "sync_all" && body.state) {
      const st = body.state;

      // 1. Simpan Config (tema & profil)
      const configSheet = ss.getSheetByName("Config");
      writeRows(configSheet, ["key", "value_json"], [
        { key: "tema", value_json: JSON.stringify(st.tema || {}) },
        { key: "profil", value_json: JSON.stringify(st.profil || {}) }
      ]);

      // 2. Simpan Berita
      writeRows(
        ss.getSheetByName("Berita"),
        ["id", "judul", "ringkasan", "isi", "gambar", "status", "tanggal"],
        st.berita || []
      );

      // 3. Simpan Agenda
      writeRows(
        ss.getSheetByName("Agenda"),
        ["id", "nama_kegiatan", "deskripsi", "tanggal", "lokasi", "info_terbaru", "status"],
        (st.agenda || []).map(a => ({ ...a, info_terbaru: a.info_terbaru ? "TRUE" : "FALSE" }))
      );

      // 4. Simpan Galeri
      writeRows(
        ss.getSheetByName("Galeri"),
        ["id", "judul", "keterangan", "gambar", "status", "tanggal"],
        st.galeri || []
      );

      // 5. Simpan Keuangan
      writeRows(
        ss.getSheetByName("Keuangan"),
        ["id", "jenis", "tanggal", "kategori", "nominal", "uraian", "lampiran_url", "lampiran_nama", "lampiran_tipe", "status"],
        st.keuangan || []
      );

      // 6. Simpan Logs
      writeRows(
        ss.getSheetByName("Logs"),
        ["id", "aksi", "modul", "detail", "waktu", "pengguna"],
        (st.logs || []).slice(0, 25)
      );

      return jsonResponse({ ok: true, message: "Data berhasil disinkronkan ke Google Spreadsheet." });
    }

    return jsonResponse({ ok: false, error: "Aksi tidak dikenali." });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function readSheetRows(sheet) {
  if (!sheet || sheet.getLastRow() < 2) return [];
  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(h => String(h).trim());
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const obj = {};
    let hasData = false;
    headers.forEach((h, idx) => {
      let val = values[i][idx];
      if (val instanceof Date) {
        val = val.toISOString();
      }
      if (val !== "" && val !== null && val !== undefined) hasData = true;
      obj[h] = val !== undefined && val !== null ? String(val) : "";
    });
    if (hasData) rows.push(obj);
  }
  return rows;
}

function writeRows(sheet, headers, items) {
  sheet.clearContents();
  sheet.appendRow(headers);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
  if (!items || !items.length) return;

  const rows = items.map(item => headers.map(h => {
    const val = item[h];
    if (val === undefined || val === null) return "";
    // Catatan batas sel Google Sheets (50.000 karakter)
    const str = String(val);
    return str.length > 49500 ? "" : str;
  }));

  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
