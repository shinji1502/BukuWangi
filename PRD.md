# PRD: Aplikasi Pencatatan Stok & Keuangan Parfum (Multi-Device Realtime)

## 1. Ringkasan Produk
Aplikasi web *mobile-first* yang responsif di desktop untuk mencatat stok parfum per varian (beserta foto), pemasukan penjualan, pengeluaran/modal, jumlah terjual, dan laba. Aplikasi menggunakan **Supabase (Database, Storage, dan Realtime)** sehingga perubahan stok atau transaksi dari 1 HP otomatis muncul di HP lain tanpa perlu *refresh* halaman.

## 2. Tech Stack
- **Frontend:** React (Vite) + Tailwind CSS
- **Icons:** Lucide React (`lucide-react`)
- **Charts:** Chart.js (`chart.js` + `react-chartjs-2`) atau Recharts (pilih yang paling ringan & responsif di layar HP)
- **Backend & Sync:** Supabase (`@supabase/supabase-js`)
  - **PostgreSQL** untuk data parfum & transaksi
  - **Supabase Storage** untuk upload foto parfum
  - **Supabase Realtime** untuk sinkronisasi otomatis lintas perangkat (3+ HP)

## 3. Arah Desain & Aturan Anti-AI Slop
Gunakan gaya **Warm Editorial Minimalist** (bersih, fungsional, terinspirasi katalog butik modern, fokus pada keterbacaan angka).
- **Palet Warna (Design Tokens):**
  - Background utama: `#FAF9F6` (Warm Off-White)
  - Surface / Card: `#FFFFFF` dengan border tipis `1px solid #E5E5E0` (tanpa drop-shadow tebal)
  - Teks utama: `#18181B` (Charcoal/Ink)
  - Teks sekunder / label: `#71717A`
  - Aksen Pemasukan / Laba: `#15803D` (Muted Emerald) dengan background badge `#F0FDF4`
  - Aksen Pengeluaran / Modal: `#B91C1C` (Muted Crimson) dengan background badge `#FEF2F2`
  - Aksen Tombol Utama: `#18181B` (Hitam tegas, teks putih)
- **Tipografi:**
  - Font: `Plus Jakarta Sans` atau `Inter`.
  - **Wajib:** Gunakan `font-variant-numeric: tabular-nums` pada semua nominal Rupiah dan angka stok agar sejajar rapi.
- **Larangan Keras (Anti-AI Slop):**
  - DILARANG menggunakan gradasi warna ungu/biru neon, efek *glassmorphism*, *glowing shadow*, atau ilustrasi generik.
  - DILARANG memasukkan data *dummy/hardcoded*. Semua data harus berasal dari Supabase (tampilkan *empty state* yang bersih jika data masih kosong).
  - DILARANG menambahkan fitur tambahan yang tidak diminta (tidak perlu tombol export CSV, tidak perlu halaman pengaturan rumit, tidak perlu sistem login kompleks).
- **Responsivitas:**
  - **Mobile (< 768px):** Navigasi berupa *Bottom Navigation Bar* (3 tab: Ringkasan, Stok, Kas) agar mudah dijangkau ibu jari. Target sentuh tombol minimal `44px`.
  - **Desktop (>= 768px):** Navigasi berpindah menjadi *Sidebar* kiri yang ringkas atau *Top Header* bersih, dengan layout grid 2–3 kolom untuk kartu KPI dan chart.

## 4. Arsitektur Database & Storage (Supabase)
Sediakan file `supabase_schema.sql` agar user tinggal *copy-paste* ke Supabase SQL Editor.

### Tabel 1: `perfumes`
- `id`: `uuid` (Primary Key, default `gen_random_uuid()`)
- `name`: `text` (Not null) — Nama varian parfum
- `cost_per_bottle`: `numeric` (Not null) — Modal per botol (Rp)
- `initial_stock`: `integer` (Not null) — Stok awal saat input
- `current_stock`: `integer` (Not null) — Stok tersisa saat ini
- `photo_url`: `text` (Nullable) — URL publik foto parfum dari Supabase Storage
- `created_at`: `timestamptz` (Default `now()`)

### Tabel 2: `transactions`
- `id`: `uuid` (Primary Key, default `gen_random_uuid()`)
- `type`: `text` (Check: `'income'` atau `'expense'`)
- `perfume_id`: `uuid` (Nullable, Foreign Key ke `perfumes.id` ON DELETE SET NULL)
- `quantity`: `integer` (Default `0`) — Jumlah botol terjual atau dibeli
- `amount`: `numeric` (Not null) — Total nominal transaksi (Rp)
- `cost_basis`: `numeric` (Default `0`) — Total HPP (`quantity * cost_per_bottle`) saat terjadi penjualan, untuk menghitung laba akurat
- `note`: `text` (Nullable) — Catatan singkat (misal: nama varian atau keperluan pengeluaran)
- `transaction_date`: `timestamptz` (Default `now()`)

### Storage & Realtime Setup
1. **Storage Bucket:** Buat bucket publik bernama `perfume-photos` dengan policy izinkan `SELECT` dan `INSERT` untuk `anon`. Kompres gambar otomatis di sisi klien (maksimal lebar `800px`, format WebP/JPEG) sebelum upload agar cepat di jaringan seluler.
2. **RLS Policies:** Aktifkan RLS pada kedua tabel dengan policy terbuka untuk `anon` (karena dipakai internal di 3+ HP tanpa login berulang).
3. **Realtime Publication:** Sertakan perintah SQL:
   `ALTER PUBLICATION supabase_realtime ADD TABLE perfumes, transactions;`

## 5. Logika Perhitungan Keuangan
- **Total Pemasukan:** Jumlah `amount` dari `transactions` bertipe `'income'`.
- **Total Pengeluaran:** Jumlah `amount` dari `transactions` bertipe `'expense'`.
- **Total Modal Parfum:** Otomatis tercatat sebagai transaksi `'expense'` sebesar `initial_stock * cost_per_bottle` saat user menambahkan parfum baru (dan saat menambah stok/restock).
- **Total Terjual:** Jumlah `quantity` dari `transactions` bertipe `'income'`.
- **Laba (Profit):** `Total Pemasukan - Total cost_basis` (menghitung laba riil dari botol yang sudah laku terjual). Tampilkan juga selisih kas bersih (`Pemasukan - Pengeluaran`) sebagai sub-info kecil agar user paham arus kasnya.

## 6. Struktur Halaman & Fitur Inti (Hanya 3 Tab)

### Tab 1: Ringkasan (Dashboard)
1. **Indikator Status Sync:** Titik hijau kecil di pojok atas bertuliskan `Live` yang menandakan koneksi Supabase Realtime aktif.
2. **Ringkasan Angka (KPI Cards):**
   - Laba Bersih (highlight utama)
   - Total Pemasukan
   - Total Pengeluaran / Modal
   - Total Botol Terjual & Total Sisa Stok
3. **Visualisasi Chart (2 Chart):**
   - **Pie / Donut Chart:** Perbandingan proporsi **Total Modal vs Laba** (atau Pemasukan vs Pengeluaran) dengan legenda angka Rupiah yang jelas.
   - **Bar Chart:** **Arus Kas per Bulan** (Jan–Des atau 6 bulan terakhir), menampilkan dua batang berdampingan per bulan: Pemasukan (hijau muted) dan Pengeluaran (merah muted).

### Tab 2: Stok Parfum
1. **Tombol Utama:** `+ Tambah Parfum` membuka modal/drawer sederhana:
   - Upload Foto Parfum (support ambil langsung dari kamera HP atau galeri)
   - Nama Parfum
   - Modal per Botol (Rp)
   - Stok Awal (angka)
   - Saat disimpan: insert ke `perfumes` + otomatis buat catatan `expense` di `transactions` sebesar `stok_awal * modal_per_botol`.
2. **Daftar Kartu Parfum:**
   - Menampilkan foto rasio 1:1 (rapi `object-cover`), Nama Parfum, Modal/botol, Sisa Stok (badge), dan jumlah terjual.
   - Dua tombol aksi langsung di tiap kartu:
     - **`Catat Terjual`**: Input jumlah botol terjual & harga jual total (atau per botol). Saat simpan: kurangi `current_stock` di `perfumes` dan catat `income` di `transactions` lengkap dengan `cost_basis`.
     - **`+ Restock`**: Input jumlah tambahan botol & modalnya. Saat simpan: tambah `current_stock` dan catat `expense` di `transactions`.

### Tab 3: Riwayat Kas
1. **Tombol Utama:** `+ Catat Pengeluaran` (untuk mencatat pengeluaran parfum di luar stok botol, misal bubble wrap, ongkir, botol decant).
2. **Daftar Transaksi:** Urut dari terbaru, menampilkan tanggal, kategori (Penjualan / Modal / Pengeluaran), catatan, jumlah botol (jika ada), dan nominal berwarna hijau/merah.

## 7. Mekanisme Sinkronisasi Multi-Device (Wajib)
- Aplikasi harus melakukan `supabase.channel('realtime-sync')` yang mendengarkan event `postgres_changes` (`INSERT`, `UPDATE`, `DELETE`) pada tabel `perfumes` dan `transactions`.
- Begitu HP 1 menambah parfum baru, mencatat penjualan, atau mengubah stok, state di HP 2 dan HP 3 **wajib langsung ter-update otomatis** dalam hitungan detik tanpa reload halaman, termasuk angka KPI dan kedua chart.