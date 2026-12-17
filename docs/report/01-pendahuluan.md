# BAB 1 PENDAHULUAN

## 1.1 Latar Belakang

Pengelolaan koleksi, anggota, peminjaman, pengembalian, dan stok membutuhkan pencatatan konsisten. Pencatatan manual menyulitkan pemeriksaan ketersediaan, perhitungan biaya dan denda, penelusuran riwayat, serta penyusunan laporan; kesalahan stok dapat menyebabkan peminjaman buku yang tidak tersedia atau pengembalian ganda.

Pawstaka adalah sistem perpustakaan digital berbasis web (Diaz-adrianz, 2026) dengan katalog publik, pencarian dan filter, pengelolaan kategori, buku, dan anggota, pencatatan peminjaman dan pengembalian, monitoring stok, riwayat anggota, serta laporan. Backend memakai NestJS, TypeORM, dan PostgreSQL; frontend memakai React dan Vite; Docker tersedia untuk deployment.

Modul Library menjadi inti proses bisnis: kategori, buku, anggota, dan peminjaman beserta aturan stok, biaya, dan denda. Autentikasi JWT, pengguna, peran dan izin CASL, notifikasi, audit, serta storage S3 adalah infrastruktur bersama.

## 1.2 Rumusan Masalah

1. Bagaimana merancang sistem perpustakaan digital dengan katalog publik, pengelolaan koleksi dan anggota, peminjaman, pengembalian, stok, laporan, serta peran jelas?
2. Bagaimana menjaga konsistensi stok, aturan peminjaman dan pengembalian, biaya, denda, serta penghapusan data master?
3. Bagaimana menerapkan arsitektur web, REST API, hak akses, dan antarmuka yang terhubung dengan basis data?
4. Bagaimana mengemas aplikasi dengan Docker dan deployment VPS Linux memakai Nginx serta HTTPS?
5. Bagaimana menguji aturan Library melalui unit testing backend dan E2E frontend?

## 1.3 Tujuan

1. Menjelaskan analisis dan perancangan Pawstaka, terutama Library.
2. Menjelaskan implementasi basis data, hak akses, REST API, halaman frontend, kontainerisasi, dan deployment.
3. Menyajikan hasil unit testing dan E2E apa adanya, termasuk kegagalan 17 Desember 2026.
4. Mengevaluasi kesesuaian rancangan, implementasi, dokumentasi, dan bukti uji.
5. Mendokumentasikan kontribusi tim berdasarkan riwayat Git dan pull request.

## 1.4 Batasan Masalah

1. Implementasi dirinci hanya untuk Library (Book, Category, Member, Loan, Report); modul auth, identity, access-control, notification, audit, dan storage dibahas sebagai konteks.
2. Pengujian dibatasi pada unit testing backend (Jest) dan E2E frontend (Playwright); pengujian beban, penetrasi, dan produksi tidak dilakukan.
3. Biaya dan denda adalah simulasi pada data peminjaman; tidak ada payment gateway.
4. Data belum tersedia atau terverifikasi ditandai `[PERLU DILENGKAPI]` tanpa asumsi.
5. Verifikasi mengacu pada repositori 17 Desember 2026; klaim dokumentasi lama tidak dianggap hasil aktual tanpa verifikasi ulang.
