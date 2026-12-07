-- =========================================================================
-- DATABASE PROFESIONAL MASJID DARUSSALAM AL-AMIN (SUPABASE / POSTGRESQL)
-- =========================================================================
-- Jalankan seluruh script ini di menu: Supabase -> SQL Editor -> New Query -> Run

-- 1. Tabel Pengaturan & Profil Masjid (Single Row ID = 1)
CREATE TABLE IF NOT EXISTS public.pengaturan_masjid (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  tema JSONB NOT NULL DEFAULT '{}'::jsonb,
  profil JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel Informasi & Pengumuman
CREATE TABLE IF NOT EXISTS public.berita (
  id TEXT PRIMARY KEY,
  judul TEXT NOT NULL,
  ringkasan TEXT DEFAULT '',
  isi TEXT NOT NULL,
  gambar TEXT DEFAULT '',
  kategori TEXT DEFAULT '',
  youtube_url TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  tanggal TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Jika tabel berita sudah ada sebelumnya, jalankan 2 baris ini:
ALTER TABLE public.berita ADD COLUMN IF NOT EXISTS kategori TEXT DEFAULT '';
ALTER TABLE public.berita ADD COLUMN IF NOT EXISTS youtube_url TEXT DEFAULT '';

-- 3. Tabel Agenda & Jadwal Kegiatan
CREATE TABLE IF NOT EXISTS public.agenda (
  id TEXT PRIMARY KEY,
  nama_kegiatan TEXT NOT NULL,
  deskripsi TEXT DEFAULT '',
  tanggal TEXT NOT NULL,
  lokasi TEXT DEFAULT '',
  gambar TEXT DEFAULT '',
  kategori TEXT DEFAULT '',
  info_terbaru BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Jika tabel agenda sudah ada sebelumnya, jalankan 2 baris ini (foto/poster & kategori kegiatan):
ALTER TABLE public.agenda ADD COLUMN IF NOT EXISTS gambar TEXT DEFAULT '';
ALTER TABLE public.agenda ADD COLUMN IF NOT EXISTS kategori TEXT DEFAULT '';

-- 4. Tabel Galeri Dokumentasi
CREATE TABLE IF NOT EXISTS public.galeri (
  id TEXT PRIMARY KEY,
  judul TEXT NOT NULL,
  keterangan TEXT DEFAULT '',
  gambar TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  tanggal TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Tabel Laporan Keuangan & Lampiran Bukti
CREATE TABLE IF NOT EXISTS public.keuangan (
  id TEXT PRIMARY KEY,
  jenis TEXT NOT NULL CHECK (jenis IN ('pemasukan', 'pengeluaran')),
  tanggal DATE NOT NULL,
  kategori TEXT NOT NULL,
  nominal NUMERIC(15, 2) NOT NULL DEFAULT 0,
  uraian TEXT NOT NULL,
  lampiran_url TEXT DEFAULT '',
  lampiran_nama TEXT DEFAULT '',
  lampiran_tipe TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Tabel Log Aktivitas Pengurus (Audit Trail)
CREATE TABLE IF NOT EXISTS public.logs (
  id TEXT PRIMARY KEY,
  aksi TEXT NOT NULL,
  modul TEXT NOT NULL,
  detail TEXT NOT NULL,
  waktu TEXT NOT NULL,
  pengguna TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Tabel ZIS (Zakat, Infaq, Sedekah & Zakat Fitrah) dari jamaah
CREATE TABLE IF NOT EXISTS public.zis (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  whatsapp TEXT DEFAULT '',
  alamat TEXT DEFAULT '',
  jenis TEXT NOT NULL DEFAULT 'Zakat',
  tujuan TEXT DEFAULT '',
  nominal NUMERIC(15, 2) NOT NULL DEFAULT 0,
  metode TEXT DEFAULT '',
  rincian TEXT DEFAULT '',
  bukti_url TEXT DEFAULT '',
  bukti_nama TEXT DEFAULT '',
  catatan TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru', 'terkonfirmasi')),
  tanggal TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_zis_tanggal ON public.zis (tanggal DESC);
ALTER TABLE public.zis ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Akses penuh zis" ON public.zis;
CREATE POLICY "Akses penuh zis" ON public.zis FOR ALL USING (true) WITH CHECK (true);

-- Indeks untuk mempercepat query beranda & dashboard
CREATE INDEX IF NOT EXISTS idx_berita_tanggal ON public.berita (tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_agenda_tanggal ON public.agenda (tanggal ASC);
CREATE INDEX IF NOT EXISTS idx_keuangan_tanggal ON public.keuangan (tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_logs_created ON public.logs (created_at DESC);

-- Aktifkan Row Level Security (RLS) & Kebijakan Akses
ALTER TABLE public.pengaturan_masjid ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.berita ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agenda ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.galeri ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.keuangan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logs ENABLE ROW LEVEL SECURITY;

-- Hapus policy lama jika dijalankan ulang
DROP POLICY IF EXISTS "Akses penuh pengaturan" ON public.pengaturan_masjid;
DROP POLICY IF EXISTS "Akses penuh berita" ON public.berita;
DROP POLICY IF EXISTS "Akses penuh agenda" ON public.agenda;
DROP POLICY IF EXISTS "Akses penuh galeri" ON public.galeri;
DROP POLICY IF EXISTS "Akses penuh keuangan" ON public.keuangan;
DROP POLICY IF EXISTS "Akses penuh logs" ON public.logs;

CREATE POLICY "Akses penuh pengaturan" ON public.pengaturan_masjid FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Akses penuh berita" ON public.berita FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Akses penuh agenda" ON public.agenda FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Akses penuh galeri" ON public.galeri FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Akses penuh keuangan" ON public.keuangan FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Akses penuh logs" ON public.logs FOR ALL USING (true) WITH CHECK (true);

-- =========================================================================
-- STORAGE BUCKET UNTUK FOTO BACKGROUND, BANNER, GALERI & PDF KEUANGAN
-- =========================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('masjid-media', 'masjid-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public Baca Media" ON storage.objects;
DROP POLICY IF EXISTS "Public Upload Media" ON storage.objects;
DROP POLICY IF EXISTS "Public Update Media" ON storage.objects;
DROP POLICY IF EXISTS "Public Delete Media" ON storage.objects;

CREATE POLICY "Public Baca Media" ON storage.objects FOR SELECT USING (bucket_id = 'masjid-media');
CREATE POLICY "Public Upload Media" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'masjid-media');
CREATE POLICY "Public Update Media" ON storage.objects FOR UPDATE USING (bucket_id = 'masjid-media');
CREATE POLICY "Public Delete Media" ON storage.objects FOR DELETE USING (bucket_id = 'masjid-media');
