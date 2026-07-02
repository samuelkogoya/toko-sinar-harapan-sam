<!-- markdownlint-disable -->
# 🏪 Toko Sinar Harapan — Sistem Informasi Penjualan

Sebuah Sistem Informasi Penjualan (SPA - Single Page Application) berbasis Web yang dikembangkan untuk memenuhi tugas **Final Project - Management Information Systems**.

Proyek ini menggunakan **Premium Dark Theme** dan dirancang untuk membantu pemilik usaha (studi kasus: Toko Sinar Harapan) dalam mencatat transaksi, memantau persediaan barang, serta mengambil keputusan bisnis berbasis data.

---

## 🎯 Pencapaian Mata Kuliah (MIS)

Sistem ini secara komprehensif mengimplementasikan konsep-konsep inti dari *Management Information Systems*, meliputi:
1. **TPS (Transaction Processing System):** Modul kasir/transaksi yang memproses penjualan secara real-time, secara otomatis memotong stok produk, dan menghitung total harga (Harga × Jumlah). Dilengkapi dengan perlindungan stok agar tidak menjadi negatif.
2. **MIS (Management Information System):** Modul pelaporan yang merangkum data operasional menjadi laporan penjualan (per produk dan harian) untuk evaluasi performa bisnis.
3. **DSS (Decision Support System):** Sistem peringatan stok cerdas yang mengkategorikan stok (Aman, Menipis, Perlu Restock) dan memberikan rekomendasi restock secara otomatis ketika produk mencapai batas kritis (< 5 unit).
4. **BI (Business Intelligence):** Representasi visual menggunakan grafik (Bar, Line, Doughnut) yang menampilkan tren harian, distribusi penjualan per kategori, dan statistik penjualan untuk mempermudah analisis data.

---

## 📂 Struktur Halaman / Navigasi

Sistem ini memiliki 6 menu navigasi utama sesuai instruksi proyek:
1. **Dashboard:** Menampilkan ringkasan total pendapatan, jumlah transaksi, barang terjual, produk terlaris, dan notifikasi stok rendah.
2. **Data Produk:** Mengelola master data produk (Tambah, Edit, Hapus) beserta informasi stok dan harganya.
3. **Tambah Transaksi (TPS):** Form pencatatan penjualan yang mengurangi stok secara otomatis setelah disimpan.
4. **Riwayat Transaksi:** Tabel log seluruh aktivitas penjualan yang terjadi di sistem.
5. **Laporan Penjualan (MIS):** Ringkasan analitik penjualan, persentase kontribusi produk, dan fitur pembuatan kesimpulan otomatis.
6. **Restock (DSS):** Menampilkan daftar produk yang wajib segera dipasok kembali berdasarkan ambang batas stok.
7. **Grafik (BI) - (Ekstra):** Halaman khusus visualisasi data menggunakan *Chart.js*.

---

## 🗄️ Struktur Database

Aplikasi menggunakan pendekatan Relasional Database (SQLite) dengan dua tabel utama:

### 1. Tabel `products`
Menyimpan data master barang yang dijual.
- `id` (INTEGER, PK, Auto Increment)
- `product_code` (TEXT, UNIQUE)
- `product_name` (TEXT)
- `category` (TEXT)
- `price` (INTEGER)
- `stock` (INTEGER, Default 0)

### 2. Tabel `transactions`
Menyimpan data historis penjualan yang berelasi dengan tabel produk.
- `id` (INTEGER, PK, Auto Increment)
- `transaction_date` (TEXT)
- `product_id` (INTEGER, FK)
- `quantity` (INTEGER)
- `price` (INTEGER)
- `total_price` (INTEGER)

---

## ✨ Fitur-Fitur Tambahan (Nilai Plus/Bonus)

Selain fitur minimum yang diwajibkan, sistem ini **telah mencakup SELURUH fitur opsional** untuk nilai tambahan (bonus):
- [x] **Filter transaksi** berdasarkan rentang tanggal.
- [x] **Pencarian produk** berdasarkan nama/kode.
- [x] **Filter kategori** pada halaman daftar produk.
- [x] **Tombol Cetak Laporan (Print to PDF)** dengan CSS *Print Media* khusus agar rapi di kertas.
- [x] **Ekspor laporan ke format `.CSV`**.
- [x] **Indikator warna stok** cerdas (Hijau/Kuning/Merah).
- [x] **Validasi form komprehensif** (anti input negatif dan *overselling*).
- [x] **Grafik lebih dari satu** (Terdapat 4 jenis grafik animasi).
- [x] **Desain responsif** (Tampil sempurna di Desktop, Tablet, maupun Smartphone).

---

## 🛠️ Teknologi yang Digunakan

- **Frontend:** HTML5, Vanilla CSS3, Vanilla JavaScript (ES6)
- **Database:** SQLite (melalui `sql.js` WebAssembly Port)
- **Library Tambahan:** Chart.js (Untuk visualisasi BI)
- **Arsitektur:** Client-side SPA (*Single Page Application*) dengan *Local Storage Persistence*.

---

## 🚀 Cara Menjalankan Aplikasi

Aplikasi ini menggunakan teknologi WebAssembly (`sql.js`) yang tidak mengizinkan pemuatan langsung dari skema `file:///` karena alasan keamanan *CORS/Cross-Origin* di browser modern. **Anda harus menggunakan Local Web Server.**

### Opsi 1: Menggunakan VS Code (Sangat Disarankan)
1. Buka folder proyek (`Toko Sinar Harapan`) di **Visual Studio Code**.
2. Buka panel Extensions (Ctrl+Shift+X) dan *install* ekstensi **Live Server** (oleh Ritwick Dey).
3. Buka file `index.html`, lalu klik kanan di area kodenya dan pilih **"Open with Live Server"**.
4. Browser akan otomatis terbuka dan memuat aplikasi secara instan.

### Opsi 2: Menggunakan Python (Via Terminal)
1. Buka Terminal / Command Prompt.
2. Arahkan direktori ke dalam folder proyek:
   ```bash
   cd "d:\Toko Sinar Harapan"
   ```
3. Jalankan perintah server bawaan Python:
   ```bash
   python -m http.server 8000
   ```
4. Buka browser dan akses alamat: `http://localhost:8000`

---

## 💾 Manajemen Database (Catatan Dosen)

Untuk kemudahan pengujian, database SQLite secara otomatis di-*generate* dan disimpan ke dalam memori browser (`localStorage`) pada kunjungan pertama. Data ini langsung terisi dengan **10 Produk Dummy** dan **20 Transaksi Dummy** sesuai instruksi studi kasus.

- **Mereset Database (Kembali ke kondisi awal):**
  Buka halaman Aplikasi di Browser -> Tekan `F12` (Developer Tools) -> Masuk ke tab **Application** (atau **Storage**) -> Pilih **Local Storage** -> Hapus *key* `toko_maju_jaya_db_v2`, lalu *Refresh* halaman web.

---
*Dikembangkan untuk Tugas Akhir Manajemen Sistem Informasi*
"# toko-sinar-harapan-sam" 
