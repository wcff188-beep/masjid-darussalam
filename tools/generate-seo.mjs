// =============================================================================
// GENERATOR SEO — Masjid Darussalam Al-Amin
// -----------------------------------------------------------------------------
// Membaca data PUBLIK dari Supabase (profil masjid + artikel berstatus
// "published"), lalu menghasilkan:
//   1. artikel/<judul>-<id>.html  -> halaman artikel statis (mudah dibaca Google)
//   2. sitemap.xml                -> beranda + semua artikel terbit
//   3. Pembaruan index.html       -> data terstruktur (schema) + NAP + arsip link
//
// Jalankan:  node tools/generate-seo.mjs      (butuh Node.js 18 ke atas)
// Otomatis:  lihat .github/workflows/seo.yml  (jalan tiap hari + bisa manual)
//
// KEAMANAN: hanya kolom profil yang diizinkan (WHITELIST) yang dibaca.
// Username/password admin TIDAK pernah dibaca atau ditulis ke file mana pun.
// =============================================================================

import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = (process.env.SITE_URL || "https://www.masjiddarussalam-alamin.web.id").replace(/\/+$/, "");

// ---------- 1. Baca konfigurasi dari assets/config.js ----------
const cfgText = readFileSync(join(ROOT, "assets/config.js"), "utf8");
const ambil = (nama) => {
  const m = cfgText.match(new RegExp(nama + "\\s*=\\s*\"([^\"]*)\""));
  return m ? m[1].trim() : "";
};
const SB_URL = (process.env.SUPABASE_URL || ambil("SUPABASE_URL")).replace(/\/+$/, "");
const SB_KEY = process.env.SUPABASE_ANON_KEY || ambil("SUPABASE_ANON_KEY");
if (!SB_URL || !SB_KEY) fail("SUPABASE_URL / SUPABASE_ANON_KEY tidak ditemukan di assets/config.js");

const sosmed = [];
{
  const blok = cfgText.match(/const SOSMED\s*=\s*\{([\s\S]*?)\};/);
  if (blok) {
    for (const m of blok[1].matchAll(/(\w+)\s*:\s*"(https?:\/\/[^"]+)"/g)) {
      if (m[1] === "whatsapp") continue;
      sosmed.push(m[2].split("?")[0]);
    }
  }
}

function fail(pesan) {
  console.error("GAGAL: " + pesan);
  process.exit(1);
}

// ---------- 2. Ambil data publik ----------
async function getJSON(path) {
  const res = await fetch(SB_URL + "/rest/v1/" + path, {
    headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY }
  });
  if (!res.ok) fail(`Supabase membalas HTTP ${res.status} untuk ${path.split("?")[0]}`);
  return res.json();
}

const cfgRows = await getJSON("pengaturan_masjid?id=eq.1&select=profil,tema");
const berita = await getJSON(
  "berita?select=id,judul,ringkasan,isi,gambar,kategori,youtube_url,tanggal&status=eq.published&order=tanggal.desc"
);
if (!Array.isArray(cfgRows) || !Array.isArray(berita)) fail("Format data dari Supabase tidak sesuai.");

// WHITELIST kolom profil (jangan tambahkan admin_user / admin_pass / rekening!)
const PROFIL_AMAN = ["nama_masjid", "sub_nama_masjid", "tagline", "alamat", "telepon", "email", "foto_hero", "logo", "catatan_footer", "hak_cipta_footer"];
const profilMentah = (cfgRows[0] && cfgRows[0].profil) || {};
const P = {};
for (const k of PROFIL_AMAN) P[k] = typeof profilMentah[k] === "string" ? profilMentah[k].trim() : "";
const tema = (cfgRows[0] && cfgRows[0].tema) || {};

const NAMA = [P.nama_masjid, P.sub_nama_masjid].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
const NAMA_RESMI = NAMA ? titleCase(NAMA) : "Masjid Darussalam Al-Amin";
const LOKASI = "Kalibaru, Cilincing, Jakarta Utara";

// ---------- 3. Helper ----------
function titleCase(s) {
  return s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
}
const esc = (t) =>
  String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const jsonSafe = (obj) => JSON.stringify(obj, null, 2).replace(/</g, "\\u003c");
const urlHttp = (u) => (/^https?:\/\//i.test(u || "") ? u : "");

function slugify(judul, id) {
  const dasar = String(judul || "artikel")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/g, "");
  const kode = String(id || "").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(-10);
  return (dasar || "artikel") + (kode ? "-" + kode : "");
}

function telE164(t) {
  const d = String(t || "").replace(/[^\d+]/g, "");
  if (!d) return "";
  if (d.startsWith("+")) return d;
  if (d.startsWith("0")) return "+62" + d.slice(1);
  if (d.startsWith("62")) return "+" + d;
  return d;
}

function tanggalID(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
}
const tgl10 = (iso) => {
  const d = new Date(iso);
  return isNaN(d) ? "" : d.toISOString().slice(0, 10);
};

function youtubeId(url) {
  const m = String(url || "").trim().match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([A-Za-z0-9_-]{11})/);
  return m ? m[1] : "";
}

function renderIsi(teks) {
  return String(teks || "")
    .split(/\n\s*\n|\n/).map((x) => x.trim()).filter(Boolean)
    .map((baris) => {
      const subjudul = baris.length <= 70 && !/[.!?:,;]$/.test(baris);
      return subjudul ? `<h3>${esc(baris)}</h3>` : `<p>${esc(baris)}</p>`;
    }).join("\n        ");
}

function ringkasan(a) {
  const sumber = a.ringkasan && a.ringkasan.trim() ? a.ringkasan : a.isi;
  const bersih = String(sumber || "").replace(/\s+/g, " ").trim();
  return bersih.length > 155 ? bersih.slice(0, 152).replace(/\s+\S*$/, "") + "..." : bersih;
}

function gambarArtikel(a) {
  const g = urlHttp(a.gambar);
  if (g) return g;
  const yt = youtubeId(a.youtube_url);
  return yt ? `https://img.youtube.com/vi/${yt}/hqdefault.jpg` : "";
}

function varsTema() {
  const t = tema || {};
  const v = {
    "--hijau-tua": t.primary, "--hijau-sedang": t.secondary, "--hijau-cerah": t.secondary,
    "--emas": t.accent, "--emas-terang": t.banner_accent || t.accent,
    "--latar": t.bg, "--putih": t.surface, "--teks": t.text,
    "--banner-mulai": t.banner_start, "--banner-tengah": t.banner_mid || t.primary,
    "--banner-akhir": t.banner_end || t.secondary, "--banner-aksen": t.banner_accent || t.accent,
    "--banner-teks": t.banner_text, "--latar-gelap": t.latar_gelap
  };
  const aman = (x) => typeof x === "string" && /^#[0-9a-fA-F]{3,8}$/.test(x.trim());
  const baris = Object.entries(v).filter(([, x]) => aman(x)).map(([k, x]) => `${k}:${x.trim()}`);
  return baris.length ? `:root{${baris.join(";")}}` : "";
}

// ---------- 4. Data terstruktur & NAP untuk beranda ----------
function ldBeranda() {
  const masjid = {
    "@type": "Mosque",
    "@id": BASE + "/#masjid",
    name: NAMA_RESMI,
    url: BASE + "/",
    description: `${NAMA_RESMI} di ${LOKASI}. Informasi profil, agenda kegiatan, kajian, berita, laporan keuangan, dan donasi ZIS.`,
    address: {
      "@type": "PostalAddress",
      ...(P.alamat ? { streetAddress: P.alamat } : {}),
      addressLocality: LOKASI,
      addressRegion: "DKI Jakarta",
      addressCountry: "ID"
    }
  };
  if (telE164(P.telepon)) masjid.telephone = telE164(P.telepon);
  if (P.email) masjid.email = P.email;
  const gambar = urlHttp(P.foto_hero) || urlHttp(P.logo);
  if (gambar) masjid.image = gambar;
  if (urlHttp(P.logo)) masjid.logo = P.logo;
  if (sosmed.length) masjid.sameAs = sosmed;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite", "@id": BASE + "/#website", url: BASE + "/", name: NAMA_RESMI,
        alternateName: [NAMA_RESMI + " Kalibaru", "Masjid Al-Amin Cilincing"], inLanguage: "id-ID"
      },
      masjid
    ]
  };
}

// ---------- 5. Halaman artikel statis ----------
const daftar = berita
  .filter((a) => a && a.id != null && a.judul)
  .map((a) => ({ ...a, slug: slugify(a.judul, a.id) }));
// pastikan slug unik
{
  const pakai = new Map();
  for (const a of daftar) {
    const n = (pakai.get(a.slug) || 0) + 1;
    pakai.set(a.slug, n);
    if (n > 1) a.slug += "-" + n;
  }
}

function footerNAP() {
  const baris = [];
  baris.push(`<strong>${esc(NAMA_RESMI)}</strong>`);
  if (P.alamat) baris.push(esc(P.alamat) + ", " + esc(LOKASI));
  else baris.push(esc(LOKASI));
  if (P.telepon) baris.push(`Telp/WA: <a href="tel:${esc(telE164(P.telepon))}">${esc(P.telepon)}</a>`);
  if (P.email) baris.push(`Email: <a href="mailto:${esc(P.email)}">${esc(P.email)}</a>`);
  return baris.join("<br>");
}

function halamanArtikel(a) {
  const url = `${BASE}/artikel/${a.slug}.html`;
  const desk = ringkasan(a);
  const gbr = gambarArtikel(a);
  const gambarHttp = urlHttp(a.gambar);
  const yt = youtubeId(a.youtube_url);
  const judulTab = `${a.judul} - ${NAMA_RESMI}`;
  const lain = daftar.filter((x) => x.slug !== a.slug).slice(0, 5);

  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": url + "#artikel",
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        headline: a.judul.slice(0, 110),
        description: desk,
        inLanguage: "id-ID",
        datePublished: new Date(a.tanggal).toISOString(),
        dateModified: new Date(a.tanggal).toISOString(),
        ...(a.kategori ? { articleSection: a.kategori } : {}),
        ...(gbr ? { image: [gbr] } : {}),
        author: { "@type": "Organization", name: NAMA_RESMI, url: BASE + "/" },
        publisher: {
          "@type": "Organization", name: NAMA_RESMI, url: BASE + "/",
          ...(urlHttp(P.logo) ? { logo: { "@type": "ImageObject", url: P.logo } } : {})
        }
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Beranda", item: BASE + "/" },
          { "@type": "ListItem", position: 2, name: "Informasi", item: BASE + "/#berita" },
          { "@type": "ListItem", position: 3, name: a.judul, item: url }
        ]
      }
    ]
  };

  const brand = urlHttp(P.logo)
    ? `<img src="${esc(P.logo)}" alt="Logo ${esc(NAMA_RESMI)}" id="brandIcon" width="44" height="44">`
    : `<span class="brand-icon" id="brandIcon">DA</span>`;

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(judulTab)}</title>
  <meta name="description" content="${esc(desk)}" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <link rel="canonical" href="${esc(url)}" />
  <meta property="og:type" content="article" />
  <meta property="og:locale" content="id_ID" />
  <meta property="og:site_name" content="${esc(NAMA_RESMI)}" />
  <meta property="og:title" content="${esc(a.judul)}" />
  <meta property="og:description" content="${esc(desk)}" />
  <meta property="og:url" content="${esc(url)}" />
  ${gbr ? `<meta property="og:image" content="${esc(gbr)}" />\n  <meta name="twitter:image" content="${esc(gbr)}" />` : ""}
  <meta name="twitter:card" content="${gbr ? "summary_large_image" : "summary"}" />
  <meta name="twitter:title" content="${esc(a.judul)}" />
  <meta name="twitter:description" content="${esc(desk)}" />
  <meta property="article:published_time" content="${esc(new Date(a.tanggal).toISOString())}" />
  <script type="application/ld+json">
${jsonSafe(ld)}
  </script>
  <link rel="preload" href="../assets/fonts/plus-jakarta-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="../assets/css/style.css" />
  <style>${varsTema()}
    .nap { font-size: 0.9rem; line-height: 1.7; }
    .nap a, .terkait a { color: inherit; }
    .terkait { margin-top: 2.2rem; padding-top: 1.2rem; border-top: 1px solid var(--garis); }
    .terkait h2 { font-size: 1.05rem; font-weight: 800; margin-bottom: 0.6rem; }
    .terkait ul { list-style: none; }
    .terkait li { margin: 0.35rem 0; }
    .terkait a { color: var(--hijau-sedang); font-weight: 600; text-decoration: none; }
    .terkait a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <header>
    <div class="nav-wrap">
      <a class="brand" href="../index.html" id="brandLink">
        ${brand}
        <span class="brand-text">
          <span class="brand-title">${esc(P.nama_masjid || "MASJID DARUSSALAM")}</span>
          <span class="brand-sub">${esc(P.sub_nama_masjid || "AL-AMIN")}</span>
        </span>
      </a>
      <button class="hamburger" id="btnMenu" aria-label="Buka Menu Navigasi">
        <span></span><span></span><span></span>
      </button>
      <nav id="navUtama">
        <a href="../index.html#beranda">Beranda</a>
        <a href="../index.html#profil">Profil</a>
        <a href="../index.html#berita">Informasi</a>
        <a href="https://zakat-darussalam.vercel.app" target="_blank" rel="noopener noreferrer">ZIS</a>
        <a href="../index.html#jadwal">Jadwal</a>
        <a href="../index.html#laporan">Laporan</a>
      </nav>
    </div>
  </header>

  <div class="page-shell">
    <section class="detail-banner">
      <h1>${esc(a.judul)}</h1>
      <div class="crumb">
        <a href="../index.html">Beranda</a><span class="sep">›</span><a href="../index.html#berita">Informasi</a><span class="sep">›</span><span class="now">${esc(a.judul.length > 50 ? a.judul.slice(0, 50) + "…" : a.judul)}</span>
      </div>
    </section>

    <main class="detail-wrap">
      <article>
        ${a.kategori ? `<span class="detail-pill">${esc(a.kategori)}</span>` : ""}
        <h2 class="detail-title">${esc(a.judul)}</h2>
        ${a.ringkasan ? `<p class="detail-ringkasan">${esc(a.ringkasan)}</p>` : ""}
        <div class="detail-meta">Dipublikasikan oleh Admin pada <time datetime="${esc(tgl10(a.tanggal))}">${esc(tanggalID(a.tanggal))}</time></div>
        ${gambarHttp ? `<img class="detail-img" src="${esc(gambarHttp)}" alt="${esc(a.judul)}" fetchpriority="high" decoding="async">` : ""}
        ${yt ? `<div class="yt-wrap"><iframe src="https://www.youtube-nocookie.com/embed/${yt}" title="Video: ${esc(a.judul)}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>` : ""}
        <div class="detail-isi">
        ${renderIsi(a.isi)}
        </div>
        <p style="margin-top:2rem;"><a class="btn btn-hijau" href="../index.html#berita">Kembali ke Informasi</a></p>
      </article>
      ${lain.length ? `<aside class="terkait" aria-label="Informasi lainnya">
        <h2>Informasi Lainnya</h2>
        <ul>
          ${lain.map((x) => `<li><a href="${esc(x.slug)}.html">${esc(x.judul)}</a></li>`).join("\n          ")}
        </ul>
      </aside>` : ""}
    </main>
  </div>

  <footer id="footer">
    <div class="container" style="padding-top:2.25rem;padding-bottom:2.25rem;">
      <address class="nap" style="font-style:normal;margin-bottom:0.8rem;">${footerNAP()}</address>
      ${P.catatan_footer ? `<p style="margin-bottom:0.65rem;opacity:0.92;max-width:760px;">${esc(P.catatan_footer)}</p>` : ""}
      <div class="footer-bottom">
        <p style="font-size:0.84rem;opacity:0.78;">${esc(P.hak_cipta_footer || "")}</p>
      </div>
    </div>
  </footer>

  <script>
    document.getElementById("btnMenu").addEventListener("click", function () {
      document.getElementById("navUtama").classList.toggle("aktif");
    });
  </script>
</body>
</html>
`;
}

// ---------- 6. Tulis file ----------
const dirArtikel = join(ROOT, "artikel");
mkdirSync(dirArtikel, { recursive: true });
const dibuat = new Set();
for (const a of daftar) {
  writeFileSync(join(dirArtikel, a.slug + ".html"), halamanArtikel(a), "utf8");
  dibuat.add(a.slug + ".html");
}
// hapus halaman artikel yang sudah tidak terbit / dihapus
let dihapus = 0;
for (const f of readdirSync(dirArtikel)) {
  if (f.endsWith(".html") && !dibuat.has(f)) { unlinkSync(join(dirArtikel, f)); dihapus++; }
}

// sitemap.xml
{
  const hari = new Date().toISOString().slice(0, 10);
  const terbaru = daftar.length ? tgl10(daftar[0].tanggal) || hari : hari;
  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
  xml += `  <url>\n    <loc>${BASE}/</loc>\n    <lastmod>${terbaru}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n`;
  for (const a of daftar) {
    const lm = tgl10(a.tanggal);
    xml += `  <url>\n    <loc>${esc(BASE + "/artikel/" + a.slug + ".html")}</loc>\n${lm ? `    <lastmod>${lm}</lastmod>\n` : ""}    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>\n`;
  }
  xml += `</urlset>\n`;
  writeFileSync(join(ROOT, "sitemap.xml"), xml, "utf8");
}

// index.html: ganti isi di antara penanda
{
  const f = join(ROOT, "index.html");
  let t = readFileSync(f, "utf8");
  const ganti = (awal, akhir, isi) => {
    const i = t.indexOf(awal), j = t.indexOf(akhir);
    if (i === -1 || j === -1 || j < i) { console.warn("Penanda tidak ditemukan: " + awal); return; }
    t = t.slice(0, i + awal.length) + isi + t.slice(j);
  };
  ganti("<!--SEO:LD-START-->", "<!--SEO:LD-END-->", `\n  <script type="application/ld+json" id="ldJson">\n${jsonSafe(ldBeranda())}\n  </script>\n  `);
  const og = urlHttp(P.foto_hero) || urlHttp(P.logo);
  ganti("<!--SEO:OG-START-->", "<!--SEO:OG-END-->", og ? `\n  <meta property="og:image" content="${esc(og)}" />\n  <meta name="twitter:image" content="${esc(og)}" />\n  ` : "");
  const arsip = daftar.slice(0, 12);
  ganti(
    "<!--SEO:ARSIP-START-->", "<!--SEO:ARSIP-END-->",
    arsip.length
      ? `\n    <nav class="arsip-informasi" aria-label="Arsip informasi" style="margin-top:1.6rem;">\n      <h3 style="font-size:1.05rem;font-weight:800;margin-bottom:0.6rem;">Arsip Informasi</h3>\n      <ul style="list-style:none;">\n${arsip.map((a) => `        <li style="margin:0.35rem 0;"><a href="artikel/${esc(a.slug)}.html" style="color:var(--hijau-sedang);font-weight:600;text-decoration:none;">${esc(a.judul)}</a></li>`).join("\n")}\n      </ul>\n    </nav>\n    `
      : ""
  );
  writeFileSync(f, t, "utf8");
}

console.log(`Selesai: ${daftar.length} halaman artikel dibuat, ${dihapus} dihapus.`);
console.log(`Sitemap berisi ${daftar.length + 1} URL. NAP: ${P.alamat ? "alamat ✔" : "alamat KOSONG"} | ${P.telepon ? "telepon ✔" : "telepon KOSONG"} | ${P.email ? "email ✔" : "email KOSONG"}`);
