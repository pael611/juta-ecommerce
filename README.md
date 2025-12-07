# Laporan Ilmiah Proyek: Juta E-Commerce Properti

Proyek ini adalah situs web penjualan dan pemasaran properti yang dibangun dengan HTML, Bootstrap 5, JavaScript client-side, serta integrasi Supabase (PostgreSQL + Storage). Sistem mendukung tampilan listing, detail properti, dan administrasi publikasi dengan autentikasi dan kebijakan akses (RLS).

## Bab I — Pendahuluan

### 1.1 Latar Belakang
- Kebutuhan platform pemasaran properti yang responsif, modern, dan mudah dioperasikan.
- Pengelolaan data listing, foto, dan dokumen secara efisien tanpa backend custom melalui layanan terkelola (Supabase).
- Perlunya alur publikasi yang aman dengan kontrol akses berbasis peran (Row Level Security).

Konteks bisnis: agensi/individu penjual properti membutuhkan media digital yang cepat dikembangkan, mudah dikelola, dan dapat di-host secara murah (hosting statis). Dari sisi teknis, targetnya menghindari pembuatan backend penuh, memanfaatkan Supabase untuk database, autentikasi, dan penyimpanan file.

### 1.2 Rumusan Masalah
- Bagaimana menjaga konsistensi UI antar halaman (header, nav, footer) dengan reuse template?
- Bagaimana menampilkan listing dari database dan foto utama secara efisien?
- Bagaimana merancang halaman detail yang lengkap (galeri, spesifikasi, legalitas, dokumen, peta/video, agen)?
- Bagaimana menghindari kegagalan submit (501 POST) pada server statis?
- Bagaimana menormalkan rute agar tidak terjadi 404 (penggunaan basis `/index.html` dan halaman root)?
- Bagaimana menerapkan keamanan: baca publik, tulis hanya oleh admin?

### 1.3 Tujuan Penelitian/Proyek
- Mengembangkan situs e-commerce properti dengan arsitektur client-side yang stabil.
- Mengintegrasikan Supabase untuk penyimpanan data, autentikasi, dan file (foto/dokumen).
- Mengimplementasikan alur publikasi listing yang aman, cepat, dan reliabel.

### 1.4 Manfaat
- Mempercepat time-to-market situs pemasaran properti tanpa server backend khusus.
- Menyediakan UI konsisten, data terstruktur, dan keamanan yang memadai untuk operasi admin.

### 1.5 Ruang Lingkup
- Frontend berbasis HTML/Bootstrap dengan JavaScript di klien.
- Operasi database/Storage melalui Supabase JS; tidak ada server custom.
- Fitur inti: listing, detail, filter, admin publikasi, dan keamanan dasar (RLS).

## Bab II — Tinjauan Pustaka

### 2.1 Bootstrap 5 dan Font Awesome
- Framework CSS yang mempercepat pembuatan UI responsif dan komponen siap pakai.

### 2.2 Supabase (PostgreSQL, Auth, Storage)
- Layanan backend-as-a-service: basis data PostgreSQL, autentikasi, dan storage objek.
- Mendukung Row Level Security (RLS) untuk kontrol akses granular.

### 2.3 Pola Client-Side Templating
- Reuse `header`, `nav`, `footer` via `fetch()` untuk konsistensi dan maintainability.

### 2.4 Studi Terkait dan Praktik Terbaik
- Single Page vs Multi-Page: proyek ini multi-page untuk kesederhanaan; templating menyamakan pengalaman.
- Keamanan di klien: gunakan kunci `anon` Supabase, batasi hak tulis via RLS supaya operasi admin tetap aman meski SDK di klien.
- Penyimpanan gambar: prefer CDN publik untuk foto listing; dokumen sensitif via signed URL.

## Bab III — Metodologi

### 3.1 Perancangan Sistem
- Arsitektur berbasis klien: semua UI dan sebagian besar logika berjalan di browser.
- Integrasi Supabase JS (CDN) untuk query database dan operasi storage.

Keputusan desain utama:
- Hosting statis: memudahkan deployment dan biaya rendah, konsekuensinya submit tidak boleh memakai POST ke server lokal.
- RLS sebagai lapisan keamanan: meminimalkan kebutuhan middleware backend.
- Normalisasi rute: seluruh tautan mengarah ke halaman root (`/index.html`, `/products.html`, dst.) guna mencegah 404.

### 3.2 Arsitektur & Alur Data
- `pages/index.html` dan `pages/products.html`: memanggil `fetchListings()` dari `script/script.js` untuk menampilkan grid; tautan kartu: `./detailproperti.html?id=<id>`.
- `pages/detailproperti.html`: membaca `id` dari URL, mengambil data `listings`, `listing_photos`, dan (opsional) `listing_documents` untuk render detail.
- `pages/tambahpropertyadmin.html`: guard autentikasi (cek `sb.auth.getUser()` dan tabel `admins`), submit form menulis ke `listings`, upload foto ke bucket `listing-photos`, insert ke `listing_photos`, lalu redirect ke detail.

Skema data ringkas (disesuaikan saat implementasi):
- `listings`: `id`, `title`, `location`, `price`, `type`, `size`, `description`, `certificate`, `zoning`, `agent_name`, `agent_phone`, `created_at`.
- `listing_photos`: `id`, `listing_id`, `url`, `is_primary`.
- `listing_documents` (opsional): `id`, `listing_id`, `name`, `path`.
- `admins`: `user_id` atau `email` untuk otorisasi admin.

### 3.3 Implementasi
- Templating: `pages/template/header.html`, `nav.html`, `footer.html` disisipkan dengan `fetch()`.
- Normalisasi rute ke halaman root pada navbar, breadcrumb, dan tautan internal.
- Inisialisasi `script.js` direfaktor ke `appInit()` agar event handler terpasang meskipun script dimuat dinamis.
- Form admin tidak menggunakan `method`/`action` agar submit di-handle JavaScript, menghindari 501 POST pada server statis.
- RLS: kebijakan baca publik, tulis hanya admin; Storage policy untuk bucket foto.

Detail teknis kunci:
- Supabase Client: inisialisasi melalui CDN; cek ketersediaan lalu load jika belum ada.
- Fetch & Render: loading state, empty state, dan error state ditangani di grid.
- Filter Products: lokasi, tipe, urut, serta rentang harga; fallback sort di klien.
- Upload Foto: path `listings/<id>/<filename>`, kemudian simpan URL publik ke `listing_photos`.
- Redirect: setelah insert, arahkan ke `/detailproperti.html?id=<newId>`.

## Bab IV — Hasil dan Pembahasan

### 4.1 Hasil Implementasi
- Listing grid berfungsi dengan filter lokasi, tipe, urutan, dan rentang harga (hingga 100.000.000).
- Detail properti menampilkan galeri, spesifikasi, legalitas, dokumen, peta/video, dan informasi agen.
- Admin login dan guard akses pada halaman tambah listing berjalan baik.
- Alur publikasi: autentikasi → isi form → upload foto → insert DB → redirect ke detail.

### 4.2 Pembahasan Teknis
- Arsitektur client-side memudahkan hosting statis dan mengurangi dependensi backend.
- Pola routing berbasis `id` pada detail memastikan navigasi konsisten dan dapat diandalkan.
- RLS di Supabase berhasil membatasi operasi tulis hanya untuk admin, dengan pembaca publik tetap dapat mengakses listing.
- Masalah 501 POST diatasi dengan full client-side submit ke Supabase SDK.
- Refaktor `appInit()` memastikan binding event robust walau script dimuat setelah guard.

### 4.3 Analisis Kinerja (indikatif)
- Waktu muat awal bergantung pada ukuran bundle Bootstrap dan jumlah foto; gunakan gambar terkompresi untuk performa.
- Query listings dibatasi dan bisa menggunakan pagination bila data tumbuh.
- Caching CDN untuk `listing-photos` mempercepat render galeri.

### 4.4 Risiko & Mitigasi
- Paparan `anon key`: aman jika RLS benar; pastikan kebijakan tulis tidak diberikan ke publik.
- Hotlinking gambar: gunakan path yang terkontrol; hapus objek saat listing dihapus.
- Data tidak konsisten: tambahkan constraint relasi dan validasi form di klien.

### 4.5 Keterbatasan
- Tidak ada backend custom untuk logika kompleks server-side.
- Operasi admin bergantung pada kebijakan RLS dan koneksi internet.
- Dokumen privat perlu signed URL dan manajemen masa berlaku.

## Bab V — Kesimpulan dan Saran

### 5.1 Kesimpulan
- Proyek berhasil membangun situs listing properti yang responsif, terintegrasi, dan aman.
- Reuse template dan normalisasi rute meningkatkan konsistensi dan mengurangi error navigasi.
- Alur publikasi admin menjadi stabil dan cepat.
- Kebijakan RLS dan Storage menyeimbangkan kebutuhan visibilitas publik dengan keamanan data.

### 5.2 Saran
- Pertimbangkan penggunaan signed URL untuk dokumen privat (`listing-docs`).
- Tambahkan indikator progres upload dan notifikasi keberhasilan/kegagalan.
- Buat README schema detail yang menyesuaikan kolom aktual di database.
- Implementasikan pagination/infiniti scroll pada halaman produk untuk skalabilitas.
- Pertimbangkan log audit untuk operasi admin (insert/update/delete) via tabel khusus.

## Daftar Pustaka (Rujukan)
- Dokumentasi Bootstrap 5 — https://getbootstrap.com/
- Supabase Docs (Auth, Database, Storage, RLS) — https://supabase.com/docs
- PostgreSQL Row Level Security — https://www.postgresql.org/docs/current/ddl-rowsecurity.html

## Lampiran A — Struktur Folder

```
asset/
  css/
  img/
  js/
pages/
  index.html
  products.html
  detailproperti.html
  service.html
  template/
    header.html
    nav.html
    footer.html
script/
  script.js
```

## Lampiran B — Konfigurasi Supabase (Ringkas)

### Tabel Utama
- `listings` (contoh kolom: `id`, `title`, `location`, `price`, `type`, `size`, `description`, `certificate`, `zoning`, `agent_name`, `agent_phone`).
- `listing_photos` (`listing_id`, `url`, `is_primary`).
- `listing_documents` (opsional).
- `admins` (user admin, relasi ke `auth.users`).

### Storage Buckets
- `listing-photos` (baca publik)
- `listing-docs` (opsional privat, akses via signed URL)

### Contoh Kebijakan RLS

```sql
alter table listings enable row level security;
create policy "public read listings" on listings for select to public using (true);
create policy "admin write listings" on listings for all to authenticated
  using (exists (select 1 from admins a where a.user_id = auth.uid()))
  with check (exists (select 1 from admins a where a.user_id = auth.uid()));

alter table listing_photos enable row level security;
create policy "public read photos" on listing_photos for select to public using (true);
create policy "admin write photos" on listing_photos for all to authenticated
  using (exists (select 1 from admins a where a.user_id = auth.uid()))
  with check (exists (select 1 from admins a where a.user_id = auth.uid()));
```

### Contoh Storage Policies

```sql
create policy "public read listing photos"
  on storage.objects for select
  using (bucket_id = 'listing-photos');

create policy "admin write listing photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'listing-photos' and exists (select 1 from admins a where a.user_id = auth.uid())
  );
```

## Lampiran C — Instalasi & Menjalankan (Windows)

Siapkan variabel lingkungan (dicatat lokal, diinjeksikan di klien): `SUPABASE_URL`, `SUPABASE_ANON_KEY`.

Jalankan server statis lokal:

```cmd
cd c:\Users\pael\Documents\eCommerce
python -m http.server 8000
```

Buka: `http://localhost:8000/index.html`.

## Lisensi
Proyek ini untuk keperluan pembelajaran dan pengembangan internal. Hak cipta konten (foto/dokumen) mengikuti pemilik aset masing-masing.
