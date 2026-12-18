SEO OTOMATIS - Masjid Darussalam Al-Amin
=========================================
Skrip tools/generate-seo.mjs membuat:
  - artikel/*.html  (satu halaman statis per artikel berstatus "published")
  - sitemap.xml     (beranda + semua artikel)
  - memperbarui schema/NAP & "Arsip Informasi" di index.html

CARA OTOMATIS (disarankan, jika situs ada di GitHub):
  File .github/workflows/seo.yml sudah menjalankannya tiap hari.
  Setelah menerbitkan artikel baru: GitHub -> tab Actions -> "Perbarui SEO" -> Run workflow.
  Pastikan Settings -> Actions -> General -> Workflow permissions = "Read and write".

CARA MANUAL (di laptop, butuh Node.js 18+):
  node tools/generate-seo.mjs
  lalu unggah folder artikel/, sitemap.xml, dan index.html ke hosting.

Data yang dibaca hanya yang publik. Password admin dan rekening TIDAK pernah dibaca.
