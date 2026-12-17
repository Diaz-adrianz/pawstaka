# BAB 5 PENUTUP

## 5.1 Kesimpulan

1. Pawstaka dirancang dan diimplementasikan dengan Library sebagai inti: katalog publik, kategori, buku, anggota, peminjaman, pengembalian, stok, riwayat, dan laporan. Peran Superadmin, Officer, dan Member dipisahkan lewat autentikasi serta otorisasi JWT, CASL, dan izin server.
2. Konsistensi data dijaga dengan foreign key, check constraint, soft delete data master, transaksi, dan row lock. Aturan stok habis, anggota nonaktif, jatuh tempo, pengembalian ganda, arsip kategori berisi buku, dan hapus data berriwayat telah diimplementasikan serta diuji unit.
3. Backend menyediakan REST API untuk buku, kategori, anggota, pinjaman, dan laporan; frontend menyediakan halaman publik, anggota, dan portal petugas. Docker multistage, Compose, Nginx, serta panduan VPS/HTTPS tersedia.
4. Unit testing: 5 suite lulus, 69 test lulus; coverage statements 96,35%, branches 86,36%, functions 82,6%, lines 96,66%. E2E: 48 test termasuk setup, run pertama 46 lulus dan 2 gagal (OB-13, OM-03); retry membuat OM-03 lulus, OB-13 tetap gagal, sehingga seluruh alur E2E belum lulus.
5. GitHub terverifikasi: 34 issue, 9 pull request, 69 commit, dengan bukti kontribusi enam anggota. Konfigurasi GitHub Projects, rincian peran harian, sebagian bukti deployment, dan beberapa deliverable akademik perlu dilengkapi.

## 5.2 Daftar Kontribusi Tim

Kontribusi disusun dari riwayat Git dan metadata PR publik. Pemetaan nama ke identitas Git mengikuti commit/PR; peran formal, jam kerja, dan tugas non-kode ditandai `[PERLU DILENGKAPI]`.

**Tabel 5.1 Daftar kontribusi tim**

| Nama | Identitas Git | Bukti | Ringkasan kontribusi |
| --- | --- | --- | --- |
| Aldila Zahirra Shaffa | `aldilazahrshaffa` | 2 commit; PR #36 ditutup tanpa digabung; PR #39 digabung | Pengembalian buku, denda, struktur pinjaman |
| Devi Aliyanti | `devialiyanti` | 2 commit; PR #29, #41 digabung | Manajemen anggota, kode otomatis, pilih pengguna |
| Ahmad Fadhilah Gumantara | `ahmad0f0g` | 3 commit; PR #34, #37 digabung | Penyelesaian pinjaman, validasi, biaya sewa |
| Diaz Adriasyah | `Diaz-Adrianz`, `Diaz Adrianz`, `Adrianz` | 44 commit (43 Diaz-Adrianz, 1 Adrianz); PR #30, #40 digabung | Fondasi Library, portal, dokumentasi, unit/E2E |
| Derip Abdul Rohman | `derip14` | 3 commit; PR #35 digabung | Dasbor laporan, grafik tren, kategori |
| Faiz Abdullah Fawaz | `hp` | 2 commit | Landing page dan footer |

Total 56 commit non-merge: 44 Diaz, 12 lima anggota lain. Dokumentasi hanya memuat daftar nama tanpa rincian tugas; ditandai `[PERLU DILENGKAPI]`.
