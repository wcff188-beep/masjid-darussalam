const STORAGE_KEY = "masjid_darussalam_al_amin_v10";
const SESSION_KEY = "masjid_darussalam_admin_logged_in";
const GSHEET_URL_KEY = "masjid_darussalam_gsheet_api_url";

const TEMA_PRESET = {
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
    preset: "zamrud_emas",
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
    banner_text: "#ffffff",
    radius: "10",
    font_scale: "100"
  },
  profil: {
    nama_masjid: "MASJID DARUSSALAM",
    sub_nama_masjid: "AL-AMIN",
    kicker_hero: "DEWAN KEMAKMURAN MASJID",
    tagline: "Informasi peribadatan, kajian rutin, kegiatan jamaah, dan laporan kas Masjid Darussalam Al-Amin.",
    sambutan: "Assalamu'alaikum Warahmatullahi Wabarakatuh. Portal ini dikelola oleh pengurus DKM Masjid Darussalam Al-Amin untuk memudahkan jamaah mengakses jadwal kegiatan, warta pengumuman, dokumentasi, serta catatan keuangan kas masjid secara terbuka.",
    profil_singkat: "Masjid Darussalam Al-Amin melayani ibadah harian dan Jumat, pembinaan kajian keislaman, kegiatan sosial warga, serta pengelolaan dana infaq, sedekah, dan operasional masjid.",
    foto_hero: "",
    foto_background: "",
    logo: "",
    alamat: "Jl. Darussalam Al-Amin, Lingkungan Masjid Darussalam Al-Amin",
    telepon: "+62 812-0000-0000",
    email: "sekretariat@masjiddarussalam-alamin.or.id",
    maps_embed_url: "https://maps.google.com/maps?q=Masjid%20Darussalam%20Al-Amin&t=&z=16&ie=UTF8&iwloc=&output=embed",
    maps_link_url: "https://www.google.com/maps/search/?api=1&query=Masjid+Darussalam+Al-Amin",
    catatan_footer: "Portal informasi dan pengelolaan administrasi DKM Masjid Darussalam Al-Amin.",
    hak_cipta_footer: "© 2026 DKM Masjid Darussalam Al-Amin."
  },
  berita: [],
  agenda: [],
  galeri: [],
  keuangan: [],
  logs: []
};

function getGsheetUrl() {
  // Prioritas 1: URL permanen dari assets/config.js
  if (typeof GSHEET_WEBAPP_URL !== "undefined" && GSHEET_WEBAPP_URL.trim()) {
    return GSHEET_WEBAPP_URL.trim();
  }
  // Prioritas 2: Parameter ?api=URL di link (jika dibagikan via link khusus)
  try {
    const params = new URLSearchParams(window.location.search);
    const paramApi = (params.get("api") || "").trim();
    if (paramApi && paramApi.startsWith("https://script.google.com/")) {
      localStorage.setItem(GSHEET_URL_KEY, paramApi);
      return paramApi;
    }
  } catch (_) {}
  // Prioritas 3: Tersimpan di localStorage perangkat
  return (localStorage.getItem(GSHEET_URL_KEY) || "").trim();
}

function setGsheetUrl(url) {
  const clean = (url || "").trim();
  if (clean) {
    localStorage.setItem(GSHEET_URL_KEY, clean);
  } else {
    localStorage.removeItem(GSHEET_URL_KEY);
  }
}

function normalizeState(parsed) {
  if (!parsed || typeof parsed !== "object") {
    return JSON.parse(JSON.stringify(defaultState));
  }
  return {
    tema: { ...defaultState.tema, ...(parsed.tema || {}) },
    profil: { ...defaultState.profil, ...(parsed.profil || {}) },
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
  if (dot) {
    dot.className = "sync-dot " + status;
  }
  if (label) {
    label.textContent = text;
  }
}

async function fetchStateFromGsheet() {
  const url = getGsheetUrl();
  if (!url) {
    updateSyncBadge("offline", "Mode Lokal (URL Sheets Kosong)");
    return null;
  }
  try {
    updateSyncBadge("syncing", "Memuat dari Sheets...");
    const sep = url.includes("?") ? "&" : "?";
    const res = await fetch(url + sep + "_t=" + Date.now(), {
      method: "GET",
      cache: "no-store"
    });
    const data = await res.json();
    if (data && data.ok) {
      const current = loadState();
      const merged = normalizeState({
        tema: data.tema || current.tema,
        profil: data.profil || current.profil,
        berita: data.berita || [],
        agenda: data.agenda || [],
        galeri: data.galeri || [],
        keuangan: data.keuangan || [],
        logs: data.logs || []
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      updateSyncBadge("online", "Terhubung Google Sheets");
      return merged;
    } else {
      updateSyncBadge("offline", "Gagal baca Sheets");
      return null;
    }
  } catch (err) {
    console.error("Gagal memuat dari Google Sheets:", err);
    updateSyncBadge("offline", "Koneksi Sheets Terputus");
    return null;
  }
}

async function pushStateToGsheet(state) {
  const url = getGsheetUrl();
  if (!url) {
    updateSyncBadge("offline", "Mode Lokal");
    return false;
  }
  try {
    updateSyncBadge("syncing", "Menyimpan ke Sheets...");
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "sync_all", state })
    });
    const data = await res.json();
    if (data && data.ok) {
      updateSyncBadge("online", "Tersimpan ke Google Sheets");
      return true;
    } else {
      updateSyncBadge("offline", "Gagal simpan ke Sheets");
      console.error("Respon error Sheets:", data);
      return false;
    }
  } catch (err) {
    console.error("Gagal kirim ke Google Sheets:", err);
    updateSyncBadge("offline", "Gagal kirim ke Sheets");
    return false;
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    pushStateToGsheet(state);
    return true;
  } catch (e) {
    alert("Penyimpanan lokal browser penuh karena ukuran berkas melebihi batas. Kurangi ukuran gambar atau PDF yang diunggah.");
    return false;
  }
}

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
  const t = { ...defaultState.tema, ...(temaObj || {}) };
  const s = t.banner_start || "#081c14";
  const m = t.banner_mid || t.primary || "#0c3525";
  const e = t.banner_end || t.secondary || "#17523b";

  const gradientLayer = `linear-gradient(135deg, ${s} 0%, ${m} 55%, ${e} 100%)`;
  if (profil && profil.foto_hero) {
    heroEl.style.backgroundImage =
      `linear-gradient(180deg, ${s}c2 0%, ${m}d9 55%, ${s}ec 100%), url("${profil.foto_hero}")`;
  } else {
    heroEl.style.backgroundImage = gradientLayer;
  }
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

function resolveMapsEmbedUrl(profil) {
  const raw = (profil.maps_embed_url || "").trim();
  if (raw) {
    const match = raw.match(/src=["']([^"']+)["']/i);
    if (match && match[1]) return match[1];
    if (raw.startsWith("http://") || raw.startsWith("https://")) {
      if (raw.includes("output=embed") || raw.includes("/maps/embed")) return raw;
      return "https://maps.google.com/maps?q=" + encodeURIComponent(profil.alamat || "Masjid Darussalam Al-Amin") + "&t=&z=16&ie=UTF8&iwloc=&output=embed";
    }
  }
  const query = encodeURIComponent(profil.alamat || "Masjid Darussalam Al-Amin");
  return `https://maps.google.com/maps?q=${query}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
}

function resolveMapsLinkUrl(profil) {
  const link = (profil.maps_link_url || "").trim();
  if (link && (link.startsWith("http://") || link.startsWith("https://"))) return link;
  const query = encodeURIComponent(profil.alamat || "Masjid Darussalam Al-Amin");
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

function addLog(state, aksi, modul, detail) {
  state.logs.unshift({
    id: Date.now() + Math.random(),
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
  });
  state.logs = state.logs.slice(0, 20);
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

function compressImageFile(file, maxWidth = 720, quality = 0.68) {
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
        const compressedUrl = canvas.toDataURL("image/jpeg", quality);
        resolve({
          name: file.name,
          type: "image/jpeg",
          dataUrl: compressedUrl
        });
      };
      img.onerror = () => {
        resolve({ name: file.name, type: file.type || "", dataUrl: ev.target.result || "" });
      };
      img.src = ev.target.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

function readFileAsData(fileInput) {
  return new Promise((resolve) => {
    const file = fileInput && fileInput.files && fileInput.files[0];
    if (!file) {
      resolve(null);
      return;
    }
    if (file.type && file.type.startsWith("image/")) {
      compressImageFile(file).then(resolve);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result || "";
      if (dataUrl.length > 48000) {
        alert("Ukuran file PDF terlalu besar untuk disimpan langsung ke sel Google Spreadsheet (maksimal ~35 KB). Gunakan PDF yang lebih ringkas atau unggah foto bukti yang sudah dikompres.");
      }
      resolve({
        name: file.name,
        type: file.type || "",
        dataUrl
      });
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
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
