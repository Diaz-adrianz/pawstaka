# BAB 4 IMPLEMENTASI DAN PENGUJIAN

## 4.1 Lingkungan Pengembangan

Verifikasi memakai macOS, Node.js 22.18.0, npm 10.9.3, PostgreSQL 18.0, Redis 7, Docker 28.3.2, dan Git 2.50.1; proyek mensyaratkan Node.js 20+. Backend/frontend berjalan lokal; berkas Docker diperiksa sebagai konfigurasi.

**Tabel 4.1 Lingkungan pengembangan dan verifikasi**

| Komponen | Versi/konfigurasi | Fungsi |
| --- | --- | --- |
| Sistem operasi | macOS 15.8.1 | Lingkungan lokal |
| Node.js, npm | 22.18.0, 10.9.3 | Runtime, build, dependensi |
| Backend | NestJS 11, TypeScript 5.7 | REST API, aturan bisnis |
| Basis data | PostgreSQL 18.0 | Data persisten |
| Cache/antrean | Redis 7, BullMQ | Cache, antrean |
| Frontend | React 19.2, Vite 8, TypeScript 6 | Antarmuka |
| Router/state | React Router 7, TanStack Query 5, Table 8, Zustand 5 | Navigasi, fetching, tabel, state |
| UI | Tailwind 4, shadcn/ui, Remix Icon | Tampilan responsif |
| Formulir | react-hook-form 7, yup 1, class-validator, zod | Validasi |
| Uji backend | Jest 30, ts-jest 29 | Unit testing |
| Uji frontend | Playwright 1.66, Chromium | E2E testing |
| Kontainer | Docker 28.3.2, Compose, Nginx Alpine | Deployment |

## 4.2 Implementasi Basis Data

Basis data dikelola dengan migration TypeORM tanpa sinkronisasi otomatis; skema Library adalah `library`.

**Tabel 4.2 Migration modul Library**

| Migration | Isi utama | Keterangan |
| --- | --- | --- |
| 1700000000000-init | Skema/tabel awal | Prasyarat foreign key |
| 1795574606358-library | Skema library, categories, books, members, loans, enum, indeks, check constraint, FK | Skema inti Library |
| 1795585487539-library_update-member | Hapus FK `members.user_id` ke `identity.users` | `user_id` jadi referensi logis unik |
| 1795600000000-library_add-pricing | Tambah `books.price`, `fine_price`, `loans.cost`, `fine_charges` | Simulasi biaya/denda |

Seeder membuat tiga peran, tiga akun awal, tiga relasi pengguna-peran, 67 permission, 114 relasi peran-permission, lima template notifikasi, lima kategori, dan sepuluh buku. Seeder kategori/buku idempoten; seeder anggota/pinjaman tidak ada. Akun awal `superadmin`, `officer`, `member` tanpa kredensial; seeder pengguna butuh `SEED_USERS_PASSWORD` (dilewati bila kosong). Kategori: Fiction, Non-fiction, Science and Technology, Self-help, Children's. Buku: Laskar Pelangi, Bumi Manusia, Sapiens, Educated, Clean Code, The Pragmatic Programmer, Atomic Habits, Deep Work, Charlotte's Web, Harry Potter and the Philosopher's Stone.

## 4.3 Peran dan Hak Akses

Peran: Superadmin, Officer (Petugas), Member (Anggota). Akses portal memakai `portal:administrator:access` dan `portal:officer:access`. Menu/aksi frontend memakai CASL; server memeriksa izin lewat guard dan dekorator Permission. Format izin Library `module:resource:action`, misalnya `library:book:create`. Baca buku dan kategori publik melalui NoAuth sehingga izin bacanya tidak ada di seed.

**Tabel 4.3 Pemetaan peran dan akses modul Library**

| Kelompok | Izin | Peran yang diberi | Keterangan |
| --- | --- | --- | --- |
| Portal | `portal:administrator:access` | Superadmin | Portal administrator |
| Portal | `portal:officer:access` | Superadmin, Officer | Portal petugas |
| Kategori | `library:category:create, update, archive, restore, delete` | Superadmin, Officer | Baca publik |
| Buku | `library:book:create, update, archive, restore, delete` | Superadmin, Officer | Baca publik |
| Anggota | `library:member:create, update, archive, restore, delete` | Superadmin, Officer | Portal petugas |
| Anggota | `library:member:read` | Superadmin, Officer; Member dengan kondisi `userId` | My Member/daftar anggota |
| Pinjaman | `library:loan:create, return` | Superadmin, Officer | Catat pinjam/kembali |
| Pinjaman | `library:loan:read` | Superadmin, Officer; Member dengan kondisi `member.userId` | Pinjaman sendiri |
| Laporan | `library:report:read` | Superadmin, Officer | Dasbor laporan |

Kondisi `member.userId = {{actor.id}}` ada di seed; My loans juga memfilter `member.userId`, tetapi keamanan utama di server. Rute `/officer` dan `/admin` dilindungi AuthRoute/CanRoute dengan ability `portal:officer` dan `portal:administrator`.

## 4.4 Daftar API Backend

Endpoint Library terbagi dalam controller books, categories, members, loans, dan reports. Respons sukses dibungkus ResponseInterceptor. Daftar memakai ResourceQueryDto (`eq`, `neq`, `lt`, `lte`, `gt`, `gte`, `in`, `nin`, `search`, `order`, `trash`, `page`, `limit`). Endpoint berizin membutuhkan *access token* sesuai peran.

**Tabel 4.4 Daftar API backend modul Library**

| Metode | Endpoint | Akses | Fungsi dan kesalahan |
| --- | --- | --- | --- |
| POST | `/library/books` | `library:book:create` | Buat buku; stok tersedia = total; sampul divalidasi/dipindahkan. 400; 404 kategori |
| GET | `/library/books` | Publik | Daftar buku: cari, kategori, urutan, trash, pagination. 400 query |
| GET | `/library/books/popular` | Publik | Lima buku terpopuler berdasarkan pinjaman |
| GET | `/library/books/latest` | Publik | Lima buku terbaru berstok |
| GET | `/library/books/:id` | Publik | Detail buku dan kategori. 404 |
| PATCH | `/library/books/:id` | `library:book:update` | Ubah buku; stok mempertahankan salinan dipinjam; sampul ganti/hapus. 400; 404; 409 stok rendah |
| PATCH | `/library/books/:id/archive` | `library:book:archive` | Soft delete ke trash. 404; 409 pinjaman aktif |
| PATCH | `/library/books/:id/restore` | `library:book:restore` | Restore dari trash. 404 |
| DELETE | `/library/books/:id` | `library:book:delete` | Hapus permanen dari trash beserta sampul. 404; 409 pinjaman/riwayat |
| POST | `/library/categories` | `library:category:create` | Buat kategori. 400 |
| GET | `/library/categories` | Publik | Daftar kategori: cari, trash, urutan, pagination. 400 query |
| GET | `/library/categories/popular` | Publik | Kategori populer dengan `loanCount` dan `bookCount` |
| GET | `/library/categories/:id` | Publik | Detail kategori. 404 |
| PATCH | `/library/categories/:id` | `library:category:update` | Ubah nama/deskripsi. 400; 404 |
| PATCH | `/library/categories/:id/archive` | `library:category:archive` | Soft delete bila tanpa buku aktif. 404; 409 berisi buku |
| PATCH | `/library/categories/:id/restore` | `library:category:restore` | Restore kategori. 404 |
| DELETE | `/library/categories/:id` | `library:category:delete` | Hapus permanen bila tanpa buku, termasuk ter-soft-delete. 404; 409 berisi buku |
| POST | `/library/members` | `library:member:create` | Buat anggota dengan kode/kontak. 400; 409 duplikat |
| GET | `/library/members` | `library:member:read` | Daftar anggota; Member dibatasi `userId`. 400; 403 |
| GET | `/library/members/:id` | `library:member:read` | Detail anggota. 404; 403 |
| PATCH | `/library/members/:id` | `library:member:update` | Ubah data dan status aktif. 400; 404 |
| PATCH | `/library/members/:id/archive` | `library:member:archive` | Soft delete ke trash. 404 |
| PATCH | `/library/members/:id/restore` | `library:member:restore` | Restore anggota. 404 |
| DELETE | `/library/members/:id` | `library:member:delete` | Hapus permanen bila tanpa riwayat pinjaman. 404; 409 |
| POST | `/library/loans` | `library:loan:create` | Catat pinjaman; kunci buku, cek stok/anggota, kurangi stok, hitung biaya. 400 jatuh tempo; 404; 409 stok/anggota |
| GET | `/library/loans` | `library:loan:read` | Daftar pinjaman; Member hanya miliknya. 400; 403 |
| GET | `/library/loans/:id` | `library:loan:read` | Detail pinjaman. 404; 403 |
| PATCH | `/library/loans/:id/return` | `library:loan:return` | Catat pengembalian; kunci loan/buku, tambah stok, hitung denda. 404; 409 sudah kembali/stok |
| GET | `/library/reports/summary` | `library:report:read` | Ringkasan koleksi, anggota, pinjaman, tren, buku/kategori populer; `from`/`to` opsional. 400 rentang terbalik |
| POST | `/storage/upload` | Terautentikasi | Presigned upload sampul; validasi akhir tetap saat membuat/mengubah buku. 400 tipe/ukuran |

## 4.5 Daftar Halaman Frontend

React Router memisahkan layout publik, autentikasi, portal petugas, dan portal administrator. Sebagian besar teks antarmuka berbahasa Inggris.

**Tabel 4.5 Daftar halaman frontend terkait Library**

| Jalur | Akses | Halaman | Isi dan aksi | Catatan |
| --- | --- | --- | --- | --- |
| `/` | Publik | Beranda | Hero, buku populer/terbaru, kategori populer, tautan katalog/My loans | `useSeo` home |
| `/catalog` | Publik | Katalog | Pencarian, filter kategori, grid, pagination, detail | `useSeo` catalog |
| `/loans` | Login | My loans | Riwayat pinjaman sendiri, status, biaya, tanggal, pagination | AuthRoute |
| `/profile/member` | Login | My Member | Kartu keanggotaan atau empty state | AuthRoute |
| `/auth/signin`, `/auth/signup` | Publik | Sign in/Sign up | Formulir masuk dan daftar | Konteks auth |
| `/officer` | `portal:officer:access`, `library:report:read` | Dashboard laporan | Ringkasan, tren, kategori/buku populer, rentang tanggal | Menu Dashboard |
| `/officer/library/categories` | `portal:officer:access` | Categories | Tabel, cari, pagination, Active/Trash, dialog, aksi | Menu Categories |
| `/officer/library/books` | `portal:officer:access` | Books | Tabel, filter, cari, trash, sort, pagination, dialog, stok, sampul | Menu Books |
| `/officer/library/stock` | `portal:officer:access` | Stock | Stok, progress bar, filter All/Out/Low, update stock | Menu Stock |
| `/officer/library/members` | `portal:officer:access` | Members | Anggota, cari, trash, sort, pagination, dialog, aksi | Menu Members |
| `/officer/library/loans` | `portal:officer:access` | Loans | Pinjaman, cari, tab status, Borrow Book, Return | Menu Loans |
| `/admin/*` | `portal:administrator:access` | Portal admin | Akun, peran, izin, activity log | Di luar Library |
| `*` | Publik | NotFound | Pesan dan tautan kembali | `PUB-07` |

Sidebar dan ResourceActions menyaring menu/aksi dengan ability CASL. Detail buku *read-only*; dialog Create/Edit mengikuti izin.

## 4.6 Kontainerisasi

Backend memakai Dockerfile dua tahap Node 20 Alpine (builder dan produksi); frontend dibangun Vite lalu disajikan Nginx Alpine dengan fallback SPA dan cache aset.

**Tabel 4.6 Layanan dan konfigurasi kontainer**

| Layanan atau berkas | Konfigurasi utama | Fungsi |
| --- | --- | --- |
| `postgres` | postgres:18, volume `postgres-data`, healthcheck `pg_isready`, port `127.0.0.1:5503:5432` | Basis data |
| `redis` | redis:7-alpine, volume `redis-data`, healthcheck `redis-cli ping` | Cache/antrean |
| `server` | `server/Dockerfile`, `server/.env`, volume log/secrets, port `127.0.0.1:5501:5001`, depends_on healthcheck | REST API |
| `web` | `web/Dockerfile`, port `127.0.0.1:5502:80` | Frontend via Nginx |
| Entrypoint | Migration, seeder, `node dist/main.js` | Menyiapkan DB saat mulai |
| Volume | `postgres-data`, `redis-data`, log, secrets | Persistensi/konfigurasi |
| Environment | Root `.env`, `server/.env`, `web/.env` saat build | Pemisahan rahasia |

Verifikasi tidak menjalankan `docker compose build` dan `up` penuh; backend dan E2E lokal, sehingga uji kontainer bersih ditandai `[PERLU DILENGKAPI]`.

## 4.7 Deployment

`docs/05-deployment.md` menjelaskan VPS Linux dengan Compose, Nginx reverse proxy untuk web/API, dan Certbot untuk HTTPS. Port publik dibatasi 22, 80, 443; PostgreSQL, Redis, dan port internal terikat loopback/jaringan internal. Prosedur mencakup clone, environment, build, Compose, virtual host, sertifikat, healthcheck, backup, dan rollback.

Homepage repositori `https://pawstaka.adrianz.me` merespons HTTP 200 (Nginx/1.24.0) pada 17 Desember 2026, tetapi `api.pawstaka.adrianz.me` tidak resolve. Domain API, IP VPS, DNS, detail sertifikat TLS, akun demo, dan kesesuaian deployment aktual ditandai `[PERLU DILENGKAPI]`.

**Tabel 4.7 Status bukti deployment**

| Komponen | Bukti | Status |
| --- | --- | --- |
| Panduan | `docs/05-deployment.md` | Dokumentasi terverifikasi |
| Domain web | Homepage; HTTP 200 pada 17 Desember 2026 | Terverifikasi terbatas HTTP |
| Domain API | Host API tidak resolve | `[PERLU DILENGKAPI]` |
| HTTPS | Panduan Certbot, akses HTTPS web | Validitas/penerbit/masa berlaku `[PERLU DILENGKAPI]` |
| IP VPS dan DNS | Tidak tercantum | `[PERLU DILENGKAPI]` |
| Compose di VPS | Konfigurasi tersedia | Bukti eksekusi `[PERLU DILENGKAPI]` |
| Akun demo LMS | Deliverable belum dicentang | `[PERLU DILENGKAPI]` |

## 4.8 Hasil Unit Testing Backend

Jest dijalankan satu worker dengan coverage service Library. Hasil 17 Desember 2026: 5 suite lulus, 69 test lulus. Snapshot: `docs/snapshots/2026-12-17-unit-test.txt` dan `2026-12-17-unit-coverage.txt`.

**Tabel 4.8 Hasil unit testing backend**

| Berkas spec | Test | Fokus | Hasil |
| --- | --- | --- | --- |
| `book.service.spec.ts` | 18 | Stok awal/update, sampul, arsip, hapus, restore, populer/terbaru | 18 lulus |
| `category.service.spec.ts` | 10 | CRUD, guard buku aktif/trashed, restore, populer | 10 lulus |
| `member.service.spec.ts` | 10 | CRUD, arsip, restore, guard riwayat, field non-null | 10 lulus |
| `loan.service.spec.ts` | 24 | Stok habis, row lock, anggota nonaktif, jatuh tempo, biaya, pengembalian ganda, denda, batas hari Asia/Jakarta | 24 lulus |
| `report.service.spec.ts` | 7 | Rentang tanggal, konversi angka, tren, buku/kategori populer | 7 lulus |
| **Total** | **69** | **Aturan bisnis Library** | **5 suite, 69 lulus** |

**Tabel 4.9 Ringkasan coverage service Library**

| Metrik | Nilai |
| --- | ---: |
| Statements | 96,35% |
| Branches | 86,36% |
| Functions | 82,6% |
| Lines | 96,66% |

Coverage dihitung untuk lima service Library. Unit test tidak menguji SQL nyata, row lock nyata, controller, guard, atau integrasi HTTP.

## 4.9 Hasil End-to-End Testing Frontend

Playwright memakai proyek setup, public, member, dan officer (Chromium, Asia/Jakarta, en-US, tanpa retry). Dua setup login dan 46 journey dijalankan terhadap backend lokal port 5001 (PostgreSQL termigrasi/terseed) dan Vite port 5173. Kredensial tidak dicantumkan.

**Tabel 4.10 Komposisi pengujian E2E**

| Spec | Proyek | Test | Cakupan | Run pertama |
| --- | --- | ---: | --- | --- |
| `auth.setup.ts` | setup | 2 | Login UI member/officer | 2 lulus |
| `public.spec.ts` | public | 7 | Beranda, katalog, cari, filter, pagination, detail, not found | 7 lulus |
| `member-loans.spec.ts` | member | 4 | Auth guard, isolasi pinjaman, empty state, tanpa aksi petugas | 4 lulus |
| `officer-books.spec.ts` | officer | 13 | Daftar, create, validasi, edit, stok, arsip, restore, hapus, cari, sampul, detail | 12 lulus, 1 gagal (OB-13) |
| `officer-categories.spec.ts` | officer | 8 | CRUD, validasi, arsip, restore, hapus, cari, pagination | 8 lulus |
| `officer-members.spec.ts` | officer | 6 | Create, edit, arsip/restore, hapus terblokir, hapus, cari | 5 lulus, 1 gagal (OM-03) |
| `officer-loans.spec.ts` | officer | 6 | Pinjam, validasi, anggota nonaktif, stok habis, kembali, tab status | 6 lulus |
| `officer-reports.spec.ts` | officer | 2 | Ringkasan/grafik, rentang tanggal | 2 lulus |
| **Total journey** |  | **46** |  | **44 lulus, 2 gagal** |
| **Termasuk setup** |  | **48** |  | **46 lulus, 2 gagal** |

Run pertama: 46 lulus, 2 gagal. Retry bersama setup login: tiga lulus, satu gagal; OM-03 lulus, OB-13 tetap gagal. Snapshot: `docs/snapshots/2026-12-17-e2e-test.txt` dan `2026-12-17-e2e-retry.txt`.

**Tabel 4.11 Rincian kegagalan E2E**

| Kode | Lokasi | Gejala | Retry | Status |
| --- | --- | --- | --- | --- |
| OB-13 | `officer-books.spec.ts` | Timeout 30 detik menunggu tombol View pada baris buku baru setelah pencarian; locator tidak ditemukan | Gagal | Perlu perbaikan |
| OM-03 | `officer-members.spec.ts` | Setelah Remove dan toast Member removed, baris arsip masih tampil di tab aktif; ekspektasi 0 baris gagal | Lulus | Flaky, perlu perbaikan |

Log juga mencatat peringatan React soal input uncontrolled menjadi controlled di halaman buku. `docs/07-testing.md` sebelumnya menyatakan 46 journey hijau; laporan memakai hasil aktual yang berbeda.

## 4.10 Pembahasan

Library memenuhi kebutuhan utama: katalog, kategori, buku, anggota, pinjam/kembali, stok, riwayat, laporan, dan hak akses. Aturan berisiko dijaga transaksi, row lock, check constraint, serta guard; 69 unit test lulus membuktikan aturan teruji dengan test double. OB-13 konsisten gagal karena tombol View tidak ditemukan setelah buku dibuat/dicari; penyebabnya perlu investigasi trace, bukan sekadar menaikkan timeout. OM-03 lulus saat retry menunjukkan perlombaan invalidasi query, refetch, dan pencarian sehingga flaky.

Unit test belum membuktikan row lock PostgreSQL nyata; E2E terbatas pada UI. Pengujian konkurensi, beban, audit keamanan, dan aksesibilitas menyeluruh belum dilakukan. Keamanan dasar (hash password, JWT, refresh cookie httpOnly, izin server, validasi DTO/unggahan, pemisahan rahasia) ada, tetapi bukan audit independen. Deliverable `docs/03-lecture.md` yang belum dicentang: proposal, dokumen use case/ERD terpisah, laporan PDF, slide, video, akun demo LMS, pengujian dan dokumentasi. Use case, ERD, dan hasil uji tersedia di laporan; PDF, slide, video, dan akun LMS belum terverifikasi.
