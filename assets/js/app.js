const STORAGE_KEY = "masjid_darussalam_al_amin_v10";
const SESSION_KEY = "masjid_darussalam_admin_logged_in";
const SB_URL_KEY = "masjid_darussalam_sb_url";
const SB_ANON_KEY = "masjid_darussalam_sb_anon";

const TEMA_PRESET = {
  navy_oranye: {
    nama: "Biru Navy & Oranye",
    deskripsi: "Biru navy tegas, aksen oranye dan cyan (gaya Masjid Sejuta Pemuda).",
    primary: "#0c1f45",
    secondary: "#1d3a8a",
    accent: "#f97316",
    bg: "#ffffff",
    surface: "#ffffff",
    text: "#1b2538",
    banner_start: "#1e3a8a",
    banner_mid: "#1e3a8a",
    banner_end: "#1e3a8a",
    banner_accent: "#f97316",
    banner_text: "#ffffff",
    latar_gelap: "#062150"
  },
  zamrud_emas: {
    nama: "Zamrud & Emas",
    deskripsi: "Hijau zamrud resmi dengan aksen emas.",
    primary: "#0c3525",
    secondary: "#15523a",
    accent: "#b88b1e",
    bg: "#f5f6f4",
    surface: "#ffffff",
    text: "#18201c",
    banner_start: "#081c14",
    banner_mid: "#0c3525",
    banner_end: "#17523b",
    banner_accent: "#d4a632",
    banner_text: "#ffffff"
  },
  safir_emas: {
    nama: "Biru Safir & Emas",
    deskripsi: "Biru tua formal dengan aksen emas hangat.",
    primary: "#102b46",
    secondary: "#194570",
    accent: "#c49423",
    bg: "#f4f6f8",
    surface: "#ffffff",
    text: "#15212d",
    banner_start: "#091827",
    banner_mid: "#102b46",
    banner_end: "#1d4f7d",
    banner_accent: "#e0b341",
    banner_text: "#ffffff"
  },
  zaitun_hangat: {
    nama: "Zaitun & Krem",
    deskripsi: "Hijau zaitun tenang dengan latar krem halus.",
    primary: "#243e29",
    secondary: "#375c3e",
    accent: "#b88928",
    bg: "#f7f6f1",
    surface: "#ffffff",
    text: "#1b241c",
    banner_start: "#142417",
    banner_mid: "#243e29",
    banner_end: "#3d6645",
    banner_accent: "#dfb44b",
    banner_text: "#ffffff"
  },
  batu_elegan: {
    nama: "Arang & Emas",
    deskripsi: "Warna gelap tegas dengan sorotan emas.",
    primary: "#19231f",
    secondary: "#283932",
    accent: "#bf9124",
    bg: "#f4f5f5",
    surface: "#ffffff",
    text: "#171d1a",
    banner_start: "#0e1411",
    banner_mid: "#19231f",
    banner_end: "#2c3f37",
    banner_accent: "#deb13f",
    banner_text: "#ffffff"
  }
};

const defaultState = {
  tema: {
    preset: "navy_oranye",
    primary: "#0c1f45",
    secondary: "#1d3a8a",
    accent: "#f97316",
    bg: "#ffffff",
    surface: "#ffffff",
    text: "#1b2538",
    banner_start: "#1e3a8a",
    banner_mid: "#1e3a8a",
    banner_end: "#1e3a8a",
    banner_accent: "#f97316",
    banner_text: "#ffffff",
    latar_gelap: "#062150",
    radius: "10",
    font_scale: "100"
  },
  profil: {
    nama_masjid: "MASJID DARUSSALAM",
    sub_nama_masjid: "AL-AMIN",
    kicker_hero: "DEWAN KEMAKMURAN MASJID",
    tagline: "Informasi peribadatan, kajian rutin, kegiatan jamaah, dan laporan kas Masjid Darussalam Al-Amin.",
    sambutan: "Assalamu'alaikum Warahmatullahi Wabarakatuh. Portal ini dikelola oleh pengurus DKM Masjid Darussalam Al-Amin untuk memudahkan jamaah mengakses jadwal kegiatan, informasi dan pengumuman, dokumentasi, serta catatan keuangan kas masjid secara terbuka.",
    profil_singkat: "Masjid Darussalam Al-Amin melayani ibadah harian dan Jumat, pembinaan kajian keislaman, kegiatan sosial warga, serta pengelolaan dana infaq, sedekah, dan operasional masjid.",
    foto_hero: "",
    foto_background: "",
    logo: "",
    alamat: "Jl. Darussalam Al-Amin, Lingkungan Masjid Darussalam Al-Amin",
    telepon: "0895637310335",
    email: "sekretariat@masjiddarussalam-alamin.or.id",
    maps_embed_url: "",
    maps_link_url: "",
    catatan_footer: "Portal informasi dan pengelolaan administrasi DKM Masjid Darussalam Al-Amin.",
    hak_cipta_footer: "© 2026 DKM Masjid Darussalam Al-Amin.",
    bank_nama: "BRI",
    bank_rekening: "080808079778",
    bank_atas_nama: "MASJID DARUSSALAM",
    saldo_kas_awal: 0,
    saldo_kas_saat_ini: 0,
    saldo_yatim_saat_ini: 0,
    saldo_updated_at: "",
    qris_gambar: "",
    zis_background: "",
    admin_user: "admin",
    admin_pass: "darussalam2026"
  },
  zis: [],
  berita: [],
  agenda: [],
  galeri: [],
  keuangan: [],
  logs: []
};

function getSupabaseCreds() {
  const cfgUrl = (typeof SUPABASE_URL !== "undefined" ? SUPABASE_URL : "").trim().replace(/\/+$/, "");
  const cfgKey = (typeof SUPABASE_ANON_KEY !== "undefined" ? SUPABASE_ANON_KEY : "").trim();
  if (cfgUrl && cfgKey) {
    return { url: cfgUrl, key: cfgKey, hardcoded: true };
  }
  const lsUrl = (localStorage.getItem(SB_URL_KEY) || "").trim().replace(/\/+$/, "");
  const lsKey = (localStorage.getItem(SB_ANON_KEY) || "").trim();
  return { url: lsUrl, key: lsKey, hardcoded: false };
}

function setSupabaseCreds(url, key) {
  const cleanUrl = (url || "").trim().replace(/\/+$/, "");
  const cleanKey = (key || "").trim();
  if (cleanUrl && cleanKey) {
    localStorage.setItem(SB_URL_KEY, cleanUrl);
    localStorage.setItem(SB_ANON_KEY, cleanKey);
  } else {
    localStorage.removeItem(SB_URL_KEY);
    localStorage.removeItem(SB_ANON_KEY);
  }
}

function sbHeaders(creds, extra = {}) {
  return {
    "apikey": creds.key,
    "Authorization": "Bearer " + creds.key,
    ...extra
  };
}

function normalizeState(parsed) {
  if (!parsed || typeof parsed !== "object") {
    return JSON.parse(JSON.stringify(defaultState));
  }
  return {
    tema: { ...defaultState.tema, ...(parsed.tema || {}) },
    profil: { ...defaultState.profil, ...(parsed.profil || {}) },
    zis: Array.isArray(parsed.zis) ? parsed.zis : [],
    berita: Array.isArray(parsed.berita) ? parsed.berita : [],
    agenda: Array.isArray(parsed.agenda) ? parsed.agenda : [],
    galeri: Array.isArray(parsed.galeri) ? parsed.galeri : [],
    keuangan: Array.isArray(parsed.keuangan) ? parsed.keuangan : [],
    logs: Array.isArray(parsed.logs) ? parsed.logs : []
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(defaultState));
    return normalizeState(JSON.parse(raw));
  } catch (e) {
    return JSON.parse(JSON.stringify(defaultState));
  }
}

function updateSyncBadge(status, text) {
  const dot = document.getElementById("syncDot");
  const label = document.getElementById("syncLabel");
  if (dot) dot.className = "sync-dot " + status;
  if (label) label.textContent = text;
}

// =========================================================================
// OPERASI DATABASE POSTGRESQL VIA REST API SUPABASE
// =========================================================================

async function fetchAllFromSupabase() {
  const creds = getSupabaseCreds();
  if (!creds.url || !creds.key) {
    updateSyncBadge("offline", "Mode Lokal (Supabase Belum Diisi)");
    return null;
  }
  try {
    updateSyncBadge("syncing", "Memuat PostgreSQL...");
    const headers = sbHeaders(creds);

    // Data ZIS (nama, WA, bukti) hanya dimuat di dashboard admin, bukan di halaman publik
    const muatZis = !!document.getElementById("pane-zis");
    const [resCfg, resBerita, resAgenda, resGaleri, resKeu, resLogs, resZis] = await Promise.all([
      fetch(`${creds.url}/rest/v1/pengaturan_masjid?id=eq.1&select=*`, { headers, cache: "no-store" }),
      fetch(`${creds.url}/rest/v1/berita?select=*&order=tanggal.desc`, { headers, cache: "no-store" }),
      fetch(`${creds.url}/rest/v1/agenda?select=*&order=tanggal.asc`, { headers, cache: "no-store" }),
      fetch(`${creds.url}/rest/v1/galeri?select=*&order=tanggal.desc`, { headers, cache: "no-store" }),
      fetch(`${creds.url}/rest/v1/keuangan?select=*&order=tanggal.desc`, { headers, cache: "no-store" }),
      fetch(`${creds.url}/rest/v1/logs?select=*&order=created_at.desc&limit=25`, { headers, cache: "no-store" }),
      muatZis ? fetch(`${creds.url}/rest/v1/zis?select=*&order=tanggal.desc`, { headers, cache: "no-store" }) : Promise.resolve(null)
    ]);

    if (!resCfg.ok || !resBerita.ok || !resAgenda.ok || !resGaleri.ok || !resKeu.ok) {
      throw new Error("Gagal membaca tabel PostgreSQL. Pastikan schema.sql sudah dijalankan.");
    }

    const [cfgRows, berita, agenda, galeri, keuangan, logs] = await Promise.all([
      resCfg.json(),
      resBerita.json(),
      resAgenda.json(),
      resGaleri.json(),
      resKeu.json(),
      resLogs.ok ? resLogs.json() : Promise.resolve([])
    ]);
    const zisRows = muatZis && resZis && resZis.ok ? await resZis.json() : null;

    const current = loadState();
    const rowCfg = Array.isArray(cfgRows) && cfgRows.length > 0 ? cfgRows[0] : null;

    const merged = normalizeState({
      tema: rowCfg && rowCfg.tema && Object.keys(rowCfg.tema).length ? { ...defaultState.tema, ...rowCfg.tema } : current.tema,
      profil: rowCfg && rowCfg.profil && Object.keys(rowCfg.profil).length ? { ...defaultState.profil, ...rowCfg.profil } : current.profil,
      berita: berita || [],
      agenda: agenda || [],
      galeri: galeri || [],
      keuangan: (keuangan || []).map((k) => ({ ...k, nominal: Number(k.nominal || 0) })),
      zis: zisRows ? zisRows.map((z) => ({ ...z, nominal: Number(z.nominal || 0) })) : current.zis,
      logs: logs || []
    });

    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    updateSyncBadge("online", "PostgreSQL Terhubung");
    return merged;
  } catch (err) {
    console.error("Supabase fetch error:", err);
    updateSyncBadge("offline", "Koneksi Database Gagal");
    return null;
  }
}

async function sbUpsertSettings(tema, profil) {
  const creds = getSupabaseCreds();
  if (!creds.url || !creds.key) return true;
  updateSyncBadge("syncing", "Menyimpan ke PostgreSQL...");
  const res = await fetch(`${creds.url}/rest/v1/pengaturan_masjid?on_conflict=id`, {
    method: "POST",
    headers: sbHeaders(creds, {
      "Content-Type": "application/json",
      "Prefer": "resolution=merge-duplicates,return=minimal"
    }),
    body: JSON.stringify([{
      id: 1,
      tema,
      profil,
      updated_at: new Date().toISOString()
    }])
  });
  if (!res.ok) {
    updateSyncBadge("offline", "Gagal Simpan Pengaturan");
    throw new Error(await res.text());
  }
  updateSyncBadge("online", "Tersimpan di PostgreSQL");
  return true;
}

async function sbUpsertRow(table, rowObj) {
  const creds = getSupabaseCreds();
  if (!creds.url || !creds.key) return true;
  updateSyncBadge("syncing", "Menyimpan ke PostgreSQL...");
  const res = await fetch(`${creds.url}/rest/v1/${table}?on_conflict=id`, {
    method: "POST",
    headers: sbHeaders(creds, {
      "Content-Type": "application/json",
      "Prefer": "resolution=merge-duplicates,return=minimal"
    }),
    body: JSON.stringify([rowObj])
  });
  if (!res.ok) {
    updateSyncBadge("offline", "Gagal Simpan Data");
    throw new Error(await res.text());
  }
  updateSyncBadge("online", "Tersimpan di PostgreSQL");
  return true;
}

async function sbDeleteRow(table, id) {
  const creds = getSupabaseCreds();
  if (!creds.url || !creds.key) return true;
  updateSyncBadge("syncing", "Menghapus dari PostgreSQL...");
  const res = await fetch(`${creds.url}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: sbHeaders(creds, { "Prefer": "return=minimal" })
  });
  if (!res.ok) {
    updateSyncBadge("offline", "Gagal Hapus Data");
    throw new Error(await res.text());
  }
  updateSyncBadge("online", "Tersimpan di PostgreSQL");
  return true;
}

async function pushFullLocalToSupabase(state) {
  const creds = getSupabaseCreds();
  if (!creds.url || !creds.key) return false;
  try {
    updateSyncBadge("syncing", "Migrasi ke PostgreSQL...");
    await sbUpsertSettings(state.tema, state.profil);
    for (const b of state.berita) await sbUpsertRow("berita", b);
    for (const a of state.agenda) await sbUpsertRow("agenda", a);
    for (const g of state.galeri) await sbUpsertRow("galeri", g);
    for (const k of state.keuangan) await sbUpsertRow("keuangan", k);
    for (const z of (state.zis || [])) await sbUpsertRow("zis", z);
    for (const l of state.logs.slice(0, 15)) {
      await sbUpsertRow("logs", {
        id: String(l.id),
        aksi: l.aksi,
        modul: l.modul,
        detail: l.detail,
        waktu: l.waktu,
        pengguna: l.pengguna || "admin"
      });
    }
    updateSyncBadge("online", "PostgreSQL Terhubung");
    return true;
  } catch (err) {
    console.error("Migrasi gagal:", err);
    updateSyncBadge("offline", "Migrasi Gagal");
    return false;
  }
}

function saveLocalCache(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

// =========================================================================
// UPLOAD MEDIA HD KE SUPABASE STORAGE BUCKET ('masjid-media')
// =========================================================================

function optimizeImageBlob(file, maxWidth = 1440, quality = 0.85) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w);
          w = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob((blob) => {
          resolve({
            blob: blob || file,
            dataUrl: canvas.toDataURL("image/jpeg", quality)
          });
        }, "image/jpeg", quality);
      };
      img.onerror = () => resolve({ blob: file, dataUrl: ev.target.result || "" });
      img.src = ev.target.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

async function uploadMediaFile(fileInput, folder = "umum") {
  const file = fileInput && fileInput.files && fileInput.files[0];
  if (!file) return null;

  const creds = getSupabaseCreds();
  const isImage = file.type && file.type.startsWith("image/");

  let uploadBlob = file;
  let fallbackDataUrl = "";
  let finalMime = file.type || "application/octet-stream";
  let ext = (file.name.split(".").pop() || "bin").toLowerCase();

  if (isImage) {
    const opt = await optimizeImageBlob(file, 1440, 0.85);
    if (opt) {
      uploadBlob = opt.blob;
      fallbackDataUrl = opt.dataUrl;
      finalMime = "image/jpeg";
      ext = "jpg";
    }
  } else {
    fallbackDataUrl = await new Promise((res) => {
      const r = new FileReader();
      r.onload = () => res(r.result || "");
      r.onerror = () => res("");
      r.readAsDataURL(file);
    });
  }

  // Jika Supabase sudah terhubung, unggah ke Cloud Storage Bucket 'masjid-media'
  if (creds.url && creds.key) {
    try {
      updateSyncBadge("syncing", "Mengunggah file ke Cloud...");
      const safeName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const uploadRes = await fetch(`${creds.url}/storage/v1/object/masjid-media/${safeName}`, {
        method: "POST",
        headers: sbHeaders(creds, {
          "Content-Type": finalMime,
          "x-upsert": "true"
        }),
        body: uploadBlob
      });

      if (uploadRes.ok) {
        const publicUrl = `${creds.url}/storage/v1/object/public/masjid-media/${safeName}`;
        updateSyncBadge("online", "PostgreSQL Terhubung");
        return {
          name: file.name,
          type: finalMime,
          dataUrl: publicUrl
        };
      } else {
        console.warn("Upload storage bucket gagal, fallback ke base64:", await uploadRes.text());
      }
    } catch (err) {
      console.warn("Error upload storage bucket:", err);
    }
  }

  return {
    name: file.name,
    type: finalMime,
    dataUrl: fallbackDataUrl
  };
}

// =========================================================================
// TEMA, BANNER, BACKGROUND & GOOGLE MAPS
// =========================================================================

function applyTheme(temaObj) {
  const t = { ...defaultState.tema, ...(temaObj || {}) };
  const root = document.documentElement;
  root.style.setProperty("--hijau-tua", t.primary || "#0c3525");
  root.style.setProperty("--hijau-sedang", t.secondary || "#15523a");
  root.style.setProperty("--hijau-cerah", t.secondary || "#1e6c4e");
  root.style.setProperty("--emas", t.accent || "#b88b1e");
  root.style.setProperty("--emas-terang", t.banner_accent || t.accent || "#d4a632");
  root.style.setProperty("--latar", t.bg || "#f5f6f4");
  root.style.setProperty("--putih", t.surface || "#ffffff");
  root.style.setProperty("--teks", t.text || "#18201c");

  root.style.setProperty("--banner-mulai", t.banner_start || "#081c14");
  root.style.setProperty("--banner-tengah", t.banner_mid || t.primary || "#0c3525");
  root.style.setProperty("--banner-akhir", t.banner_end || t.secondary || "#17523b");
  root.style.setProperty("--banner-aksen", t.banner_accent || t.accent || "#d4a632");
  root.style.setProperty("--banner-teks", t.banner_text || "#ffffff");
  root.style.setProperty("--latar-gelap", t.latar_gelap || "#1b2536");

  const scale = Number(t.font_scale) || 100;
  root.style.fontSize = (16 * (scale / 100)) + "px";

  const radiusVal = Number(t.radius);
  if (!isNaN(radiusVal)) {
    const r = Math.max(4, Math.min(24, radiusVal));
    document.querySelectorAll(".card, .panel, .stat-card, .kas-card, .maps-card, .modal-box").forEach((el) => {
      el.style.borderRadius = r + "px";
    });
  }
}

function applyHeroBanner(profil, temaObj) {
  const heroEl = document.getElementById("beranda");
  if (!heroEl) return;
  const foto = document.getElementById("heroPhoto");
  const ada = !!(profil && profil.foto_hero);
  if (foto) foto.style.backgroundImage = ada ? `url("${profil.foto_hero}")` : "none";
  heroEl.classList.toggle("no-photo", !ada);
}

function applyBackgroundPhoto(bgUrl) {
  if (bgUrl) {
    document.body.style.backgroundImage = `url("${bgUrl}")`;
    document.body.classList.add("has-bg-photo");
  } else {
    document.body.style.backgroundImage = "";
    document.body.classList.remove("has-bg-photo");
  }
}

function extractCoordsOrQuery(rawStr, fallbackAlamat) {
  const s = (rawStr || "").trim();
  if (!s) return encodeURIComponent(fallbackAlamat || "Masjid Darussalam Al-Amin");

  const atMatch = s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) return `${atMatch[1]},${atMatch[2]}`;

  const qMatch = s.match(/[?&](?:q|query)=([^&]+)/i);
  if (qMatch && qMatch[1]) return qMatch[1];

  const coordOnly = s.match(/^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/);
  if (coordOnly) return `${coordOnly[1]},${coordOnly[2]}`;

  if (!s.startsWith("http://") && !s.startsWith("https://")) {
    return encodeURIComponent(s);
  }
  return encodeURIComponent(fallbackAlamat || "Masjid Darussalam Al-Amin");
}

function resolveMapsEmbedUrl(profil) {
  const raw = (profil.maps_embed_url || "").trim();
  const alamat = (profil.alamat || "Masjid Darussalam Al-Amin").trim();

  if (raw) {
    const iframeMatch = raw.match(/src=["']([^"']+)["']/i);
    if (iframeMatch && iframeMatch[1]) return iframeMatch[1];
    if (raw.includes("/maps/embed") || raw.includes("output=embed")) return raw;
    const q = extractCoordsOrQuery(raw, alamat);
    return `https://maps.google.com/maps?q=${q}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
  }

  const linkRaw = (profil.maps_link_url || "").trim();
  if (linkRaw) {
    const qFromLink = extractCoordsOrQuery(linkRaw, alamat);
    return `https://maps.google.com/maps?q=${qFromLink}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
  }

  return `https://maps.google.com/maps?q=${encodeURIComponent(alamat)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
}

function resolveMapsLinkUrl(profil) {
  const link = (profil.maps_link_url || "").trim();
  if (link && (link.startsWith("http://") || link.startsWith("https://"))) return link;
  const query = encodeURIComponent(profil.alamat || "Masjid Darussalam Al-Amin");
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

async function recordLog(state, aksi, modul, detail) {
  const entry = {
    id: String(Date.now()) + "-" + Math.random().toString(36).slice(2, 6),
    aksi,
    modul,
    detail,
    waktu: new Date().toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }),
    pengguna: "admin"
  };
  state.logs.unshift(entry);
  state.logs = state.logs.slice(0, 25);
  saveLocalCache(state);
  try {
    await sbUpsertRow("logs", entry);
  } catch (_) {}
}

function formatRupiah(angka) {
  const num = Number(angka) || 0;
  return "Rp " + num.toLocaleString("id-ID");
}

function formatTanggal(isoStr) {
  if (!isoStr) return "-";
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return isoStr;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function formatTanggalWaktu(isoStr) {
  if (!isoStr) return "-";
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return isoStr;
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function isPdfLampiran(item) {
  if (!item || !item.lampiran_url) return false;
  const mime = (item.lampiran_tipe || "").toLowerCase();
  const nama = (item.lampiran_nama || "").toLowerCase();
  return mime.includes("pdf") || nama.endsWith(".pdf") || item.lampiran_url.startsWith("data:application/pdf");
}

function escapeHTML(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getAdminCredentials() {
  const st = loadState();
  const user = (st.profil && st.profil.admin_user) ? st.profil.admin_user : "admin";
  const pass = (st.profil && st.profil.admin_pass) ? st.profil.admin_pass : "darussalam2026";
  return { username: user, password: pass };
}

// Ambil akun terbaru dari PostgreSQL agar login tidak memakai kredensial lama
// yang tersimpan di localStorage/perangkat.
async function getAdminCredentialsFromDatabase() {
  const creds = getSupabaseCreds();
  if (!creds.url || !creds.key) {
    return getAdminCredentials();
  }

  const response = await fetch(
    `${creds.url}/rest/v1/pengaturan_masjid?id=eq.1&select=profil`,
    {
      headers: sbHeaders(creds),
      cache: "no-store"
    }
  );

  if (!response.ok) {
    throw new Error("Tidak dapat memeriksa akun dari database. Periksa koneksi Supabase.");
  }

  const rows = await response.json();
  if (!Array.isArray(rows) || !rows.length || !rows[0].profil) {
    return getAdminCredentials();
  }

  const profile = rows[0].profil;
  const latest = {
    username: profile.admin_user || "admin",
    password: profile.admin_pass || "darussalam2026"
  };

  // Perbarui cache lokal dengan profil terbaru dari database.
  const state = loadState();
  state.profil = { ...state.profil, ...profile };
  saveLocalCache(state);
  return latest;
}

async function updateAdminCredentials(oldPassword, newUsername, newPassword) {
  const st = loadState();
  const current = getAdminCredentials();
  if (oldPassword !== current.password) {
    throw new Error("Password lama tidak sesuai.");
  }
  st.profil = {
    ...st.profil,
    admin_user: newUsername.trim(),
    admin_pass: newPassword.trim()
  };
  saveLocalCache(st);
  await sbUpsertSettings(st.tema, st.profil);
  await recordLog(st, "Ubah Akun", "Pengaturan", `Username diperbarui menjadi "${st.profil.admin_user}"`);
  return true;
}


// ===== Helper Informasi: kategori & YouTube =====
const KATEGORI_INFORMASI = ["Pengumuman", "Kegiatan", "Kajian", "Laporan", "Lainnya"];

function youtubeId(url) {
  if (!url) return "";
  const m = String(url).trim().match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([A-Za-z0-9_-]{11})/);
  return m ? m[1] : "";
}

function youtubeEmbedHTML(url) {
  const id = youtubeId(url);
  if (!id) return "";
  return `<div class="yt-wrap"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="Video YouTube" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
}

function gambarInformasi(item) {
  if (item.gambar) return item.gambar;
  const id = youtubeId(item.youtube_url);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : "";
}
