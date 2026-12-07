/**
- Backend Google Apps Script untuk Portal Masjid Darussalam Al-Amin
- Menyimpan seluruh data (Tema, Profil, Berita, Agenda, Galeri, Keuangan, Logs, Admin) ke Google Spreadsheet.
 */

function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  const schemas = {
    Config: ["key", "value_json"],
    Berita: ["id", "judul", "ringkasan", "isi", "gambar", "kategori", "youtube_url", "status", "tanggal"],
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

  // Inisialisasi akun admin default jika belum ada di Config
  const configSheet = ss.getSheetByName("Config");
  const rows = readSheetRows(configSheet);
  const hasAdmin = rows.some(r => r.key === "admin_account");
  if (!hasAdmin) {
    const defaultAdmin = JSON.stringify({ username: "admin", password: "admin123" });
    configSheet.appendRow(["admin_account", defaultAdmin]);
  }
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

    // Aksi Login Admin
    if (action === "login") {
      const username = body.username;
      const password = body.password;
      const configRows = readSheetRows(ss.getSheetByName("Config"));
      let adminData = { username: "admin", password: "admin123" };
      
      configRows.forEach(r => {
        if (r.key === "admin_account" && r.value_json) {
          try { adminData = JSON.parse(r.value_json); } catch (_) {}
        }
      });

      if (username === adminData.username && password === adminData.password) {
        return jsonResponse({ ok: true, message: "Login berhasil" });
      } else {
        return jsonResponse({ ok: false, error: "Username atau password salah." });
      }
    }

    // Aksi Ganti Username & Password Admin
    if (action === "update_admin") {
      const oldPassword = body.oldPassword;
      const newUsername = body.newUsername;
      const newPassword = body.newPassword;

      const configSheet = ss.getSheetByName("Config");
      const configRows = readSheetRows(configSheet);
      let adminData = { username: "admin", password: "admin123" };
      let rowIndex = -1;

      configRows.forEach((r, idx) => {
        if (r.key === "admin_account") {
          rowIndex = idx + 2; // Baris 1 adalah header
          if (r.value_json) {
            try { adminData = JSON.parse(r.value_json); } catch (_) {}
          }
        }
      });

      if (oldPassword !== adminData.password) {
        return jsonResponse({ ok: false, error: "Password lama tidak sesuai!" });
      }

      const updatedAdmin = JSON.stringify({
        username: newUsername || adminData.username,
        password: newPassword || adminData.password
      });

      if (rowIndex > 1) {
        configSheet.getRange(rowIndex, 2).setValue(updatedAdmin);
      } else {
        configSheet.appendRow(["admin_account", updatedAdmin]);
      }

      return jsonResponse({ ok: true, message: "Username dan password berhasil diperbarui." });
    }

    if (action === "sync_all" && body.state) {
      const st = body.state;

      writeRows(ss.getSheetByName("Config"), ["key", "value_json"], [
        { key: "tema", value_json: JSON.stringify(st.tema || {}) },
        { key: "profil", value_json: JSON.stringify(st.profil || {}) }
      ]);

      // Pertahankan config admin jika sudah ada di sheet Config
      const configSheet = ss.getSheetByName("Config");
      const existingRows = readSheetRows(configSheet);
      const adminRow = existingRows.find(r => r.key === "admin_account");
      if (adminRow) {
        configSheet.appendRow(["admin_account", adminRow.value_json]);
      }

      writeRows(
        ss.getSheetByName("Berita"),
        ["id", "judul", "ringkasan", "isi", "gambar", "kategori", "youtube_url", "status", "tanggal"],
        st.berita || []
      );

      writeRows(
        ss.getSheetByName("Agenda"),
        ["id", "nama_kegiatan", "deskripsi", "tanggal", "lokasi", "info_terbaru", "status"],
        (st.agenda || []).map(a => ({ ...a, info_terbaru: a.info_terbaru ? "TRUE" : "FALSE" }))
      );

      writeRows(
        ss.getSheetByName("Galeri"),
        ["id", "judul", "keterangan", "gambar", "status", "tanggal"],
        st.galeri || []
      );

      writeRows(
        ss.getSheetByName("Keuangan"),
        ["id", "jenis", "tanggal", "kategori", "nominal", "uraian", "lampiran_url", "lampiran_nama", "lampiran_tipe", "status"],
        st.keuangan || []
      );

      writeRows(
        ss.getSheetByName("Logs"),
        ["id", "aksi", "modul", "detail", "waktu", "pengguna"],
        (st.logs || []).slice(0, URLSearchParams ? 25 : 25)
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
