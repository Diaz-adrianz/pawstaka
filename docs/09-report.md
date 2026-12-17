# LAPORAN AKHIR PENGEMBANGAN APLIKASI WEB

## Proyek Akhir Pengembangan Sistem Perpustakaan Digital — Pawstaka

**Anggota Kelompok 3**

1. Aldila Zahirra Shaffa
2. Devi Aliyanti
3. Ahmad Fadhilah Gumantara
4. Diaz Adriasyah
5. Derip Abdul Rohman
6. Faiz Abdullah Fawaz

**Metode pengembangan:** Kanban

**Tanggal verifikasi repositori:** 17 Desember 2026

Laporan disusun dari repositori Pawstaka, dokumentasi, skema basis data, konfigurasi kontainer, dan pengujian 17 Desember 2026. Pembahasan utama adalah modul Library; modul authentication, identity, access control, notification, audit, dan storage menjadi konteks arsitektur. Berkas per bab tersedia di `docs/report/`.

---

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

---

# BAB 2 LANDASAN TEORI

## 2.1 Aplikasi Web

Aplikasi web diakses melalui peramban dengan HTTP/HTTPS. Pada arsitektur *client-server*, peramban mengirim *request* dan menerima HTML, berkas statis, atau JSON. *Single-page application* memisahkan antarmuka dari API. Pawstaka memakai React di peramban, API NestJS untuk aturan bisnis, PostgreSQL untuk data persisten, dan Nginx untuk frontend sekaligus *reverse proxy* API.

## 2.2 Teknologi Frontend

Frontend memakai React 19, Vite 8, dan React Router 7. TanStack Query menangani *cache*, *refetch*, dan invalidasi; TanStack Table menyediakan pencarian, pengurutan, pemilihan baris, dan pagination. Tailwind CSS 4 dan shadcn/ui membentuk tampilan responsif; react-hook-form dengan yup menangani formulir; Zustand menyimpan state autentikasi dan kemampuan CASL. Remix Icon, Sonner, Recharts, dan Axios melengkapi ikon, toast, grafik, serta klien HTTP. Fitur Library berada di `features/library`.

## 2.3 Teknologi Backend dan Basis Data

Backend memakai NestJS 11 dan TypeScript dengan controller, service, repository, guard, pipe, interceptor, dan *exception filter*; DTO divalidasi class-validator dan *environment* divalidasi zod. TypeORM mengakses PostgreSQL 18 dengan skema `library`, `identity`, `access_control`, `auth`, `notification`, dan `audit`. Tabel memakai UUID dan `timestamptz`; data master memakai *soft delete*, peminjaman tidak. Perubahan stok berjalan dalam transaksi dengan *row lock* `pessimistic_write`. Redis 7, BullMQ, JWT dan *refresh cookie* httpOnly, CASL, serta storage kompatibel S3 melengkapi infrastruktur.

## 2.4 Pengujian Perangkat Lunak (Unit dan End-to-End)

Unit testing menguji logika terisolasi. Backend memakai Jest dan ts-jest dengan *test double* untuk repository, transaksi, storage, dan logger, tanpa PostgreSQL, Redis, S3, atau jaringan; waktu dibuat deterministik dengan *fake timer* dan zona Asia/Jakarta. E2E menguji alur pengguna melalui antarmuka sampai backend nyata dengan Playwright dan Chromium, tanpa intersepsi *request* atau HTTP langsung. Proyek E2E terbagi menjadi setup login, public, member, dan officer. Keduanya saling melengkapi; kegagalan dilaporkan tanpa mengubah ekspektasi.

## 2.5 Kontainerisasi dan Deployment

Kontainerisasi mengemas aplikasi dan dependensi agar konsisten di berbagai lingkungan. Dockerfile mengatur tahap *build* dan runtime; Docker Compose mengorkestrasi layanan, jaringan, volume, *environment*, dan healthcheck. *Multi-stage build* mengurangi dependensi pengembangan pada image runtime. Pawstaka memakai `node:20-alpine` untuk server dan `nginx:alpine` untuk frontend, dengan volume, healthcheck, serta port ke `127.0.0.1`. Entrypoint menjalankan migration, seeder, lalu aplikasi. Deployment produksi memakai VPS Linux, Nginx, Certbot, rahasia di luar repositori, serta prosedur *backup* dan *rollback*.

## 2.6 Metode Pengembangan

Kanban mengelola pekerjaan secara visual dari *backlog* hingga selesai, membatasi pekerjaan berjalan, dan memantau perpindahan status (Anderson, 2010). Proyek menerapkannya melalui issue GitHub, commit fitur, branch, pull request, dan `docs/02-plan.md`. Konfigurasi papan GitHub Projects, batas WIP, dan catatan kartu tidak terverifikasi sehingga ditandai `[PERLU DILENGKAPI]`.

## 2.7 GitHub Projects

GitHub Projects menghubungkan issue dan pull request dalam papan Kanban, tabel, atau *timeline*, dengan field seperti status dan prioritas (GitHub Docs, n.d.). Repositori memiliki 34 issue dan 9 pull request per 17 Desember 2026. Endpoint Projects mengembalikan 404 tanpa autentikasi dan `gh` tidak tersedia; nama papan, kolom, field, otomasi, dan penggunaan operasionalnya ditandai `[PERLU DILENGKAPI]`.

## 2.8 REST API

REST adalah gaya arsitektur terdistribusi tanpa status dengan sumber daya ber-URI dan metode HTTP (Fielding, 2000). REST API umumnya bertukar JSON melalui GET, POST, PATCH, PUT, dan DELETE dengan kode status sesuai. API Library mengelompokkan endpoint berdasarkan `library/books`, `library/categories`, `library/members`, `library/loans`, dan `library/reports`. Daftar data menerima filter, pencarian, pengurutan, *trash*, dan pagination. Respons dibungkus ResponseInterceptor (`statusCode`, `message`, `data`); daftar memuat `items` dan metadata halaman. Pelanggaran input, data hilang, dan konflik domain memakai 400, 404, dan 409.

---

# BAB 3 ANALISIS DAN PERANCANGAN

## 3.1 Analisis Masalah

Pengguna terdiri atas publik (katalog tanpa login), anggota (riwayat pinjaman dan keanggotaan), petugas (operasional dan laporan), serta superadmin (portal administrasi dan akses penuh petugas). Aturan kritis: stok berkurang atomik saat pinjam dan bertambah sekali saat kembali; total stok tidak boleh di bawah salinan dipinjam; kategori berisi buku tidak dapat diarsipkan atau dihapus; buku atau anggota berriwayat pinjaman tidak dapat dihapus permanen; biaya dan denda dihitung dari tanggal serta harga. Library dirancang sebagai satu modul domain dengan resource Book, Category, Member, Loan, dan Report; LoanService menjadi pusat transaksi stok, sedangkan JWT, CASL, DTO, storage S3, dan ResponseInterceptor menjadi infrastruktur bersama.

## 3.2 Metode Pengembangan dan Pengelolaan Proyek

Pekerjaan dicatat sebagai issue, dikerjakan pada branch fitur, lalu digabungkan melalui pull request. `docs/02-plan.md` memecah implementasi menjadi task skema, seeder, resource Library, halaman frontend, dan pengujian.

**Tabel 3.1 Bukti pengelolaan proyek di repositori**

| Artefak | Jumlah atau isi terverifikasi | Fungsi dalam alur kerja |
| --- | --- | --- |
| Issue GitHub | 34 issue, seluruhnya tertutup | Backlog fitur dan pengujian |
| Pull request | 9 pull request; 8 digabung, 1 ditutup tanpa digabung | Peninjauan sebelum `main` |
| Commit | 69 commit; 56 non-merge | Pencatatan perubahan kode |
| Branch | `main` dan branch fitur (manajemen anggota, pengembalian buku, loan completion, landing page, dasbor laporan) | Pekerjaan paralel |
| Dokumen rencana | `docs/02-plan.md` | Task dan kriteria verifikasi |
| Papan GitHub Projects | Tidak terverifikasi; `gh` tidak tersedia | `[PERLU DILENGKAPI]` |

Pull request digabungkan ke `main` pada 3–10 Desember 2026; PR #36 ditutup tanpa digabung dan PR #39 terkait pengembalian buku digabung. Commit setelahnya memuat perbaikan struktur pengembalian buku dan perubahan hak baca buku serta kategori menjadi publik.

## 3.3 Kebutuhan Fungsional

**Tabel 3.2 Kebutuhan fungsional sistem**

| Kode | Aktor | Kebutuhan | Implementasi/status |
| --- | --- | --- | --- |
| F-01 | Publik | Beranda: buku populer, terbaru, kategori populer | Endpoint publik popular/latest |
| F-02 | Publik | Cari katalog, filter kategori, pagination | Catalog; GET books publik |
| F-03 | Publik | Detail buku | Dialog Book Detail; GET books/:id |
| F-04 | Petugas, Superadmin | Kelola kategori: buat, ubah, arsip, restore, hapus | CRUD Category; arsip/hapus diblokir bila berisi buku |
| F-05 | Petugas, Superadmin | Kelola buku dan sampul | CRUD Book; sampul JPEG/PNG <=3 MB; soft delete |
| F-06 | Petugas, Superadmin | Ubah total stok tanpa merusak salinan dipinjam | Salinan dipinjam dipertahankan; total lebih rendah ditolak 409 |
| F-07 | Petugas, Superadmin | Pantau stok semua, habis, rendah | Halaman Stock, filter, progress bar |
| F-08 | Petugas, Superadmin | Kelola anggota: buat, ubah, aktif/nonaktif, arsip, restore, hapus | CRUD Member; hanya anggota aktif dapat meminjam |
| F-09 | Petugas, Superadmin | Catat peminjaman | POST loans transaksional; kurangi stok, hitung biaya; tolak anggota nonaktif/jatuh tempo lampau |
| F-10 | Petugas, Superadmin | Catat pengembalian | PATCH loans/:id/return; tambah stok, hitung denda; tolak pengembalian ganda |
| F-11 | Petugas, Superadmin | Daftar pinjaman: all, active, overdue, returned | Halaman Loans dengan filter status/tanggal |
| F-12 | Anggota | Riwayat pinjaman sendiri | My loans; filter `member.userId`, izin `library:loan:read` |
| F-13 | Petugas, Superadmin | Laporan koleksi, anggota, pinjaman, tren, buku/kategori populer | GET reports/summary; grafik dan kartu |
| F-14 | Pengguna | Autentikasi dan hak akses berbasis peran | Auth dan access-control; JWT, refresh cookie, CASL, Permission |
| F-15 | Pengguna | Profil keanggotaan | My Member; GET members dengan filter userId |

## 3.4 Kebutuhan Non-Fungsional

**Tabel 3.3 Kebutuhan non-fungsional dan bukti implementasi**

| Kode | Aspek | Kebutuhan | Bukti |
| --- | --- | --- | --- |
| NF-01 | Autentikasi | Endpoint nonpublik hanya untuk pengguna login | JwtAccessGuard global; NoAuth pada endpoint publik |
| NF-02 | Otorisasi | Izin diperiksa server berdasarkan peran dan kondisi | PermissionGuard, dekorator Permission, CASL |
| NF-03 | Validasi input | Input divalidasi dengan status sesuai | ValidationPipe global; DTO class-validator |
| NF-04 | Konsistensi data | Stok 0..total, berubah atomik | Check constraint, transaksi, row lock `pessimistic_write` |
| NF-05 | Integritas referensial | Relasi tanpa data yatim | Foreign key RESTRICT; guard hapus |
| NF-06 | Keamanan berkas | Sampul dibatasi tipe/ukuran dan diverifikasi | IsStorageUpload; 3 MB; HeadObject/MIME |
| NF-07 | Kinerja dasar | Pagination, filter, indeks | page/limit, indeks relasi, query laporan terbatas |
| NF-08 | Kegunaan | Responsif dan memberi umpan balik | Tailwind, shadcn/ui, toast, skeleton, dialog |
| NF-09 | Portabilitas | Jalan dengan Docker Compose | Dockerfile multi-stage, Compose, entrypoint |
| NF-10 | Operabilitas | Healthcheck, log, dokumentasi | /health, LoggerService, healthcheck, panduan |
| NF-11 | Pemeliharaan | Kode terpisah per fitur dan teruji | Feature slice, modul NestJS, 5 spec unit, 7 spec E2E |
| NF-12 | Aksesibilitas dasar | Label interaktif dikenali | `aria-label`, label formulir, peran dialog |

## 3.5 Diagram Use Case dan Skenario

**Gambar 3.1 Diagram use case sistem perpustakaan digital**

```mermaid
flowchart LR
    subgraph Aktor["Aktor"]
        PUB([Publik])
        MEM([Anggota])
        OFF([Petugas])
        SA([Superadmin])
    end

    subgraph Sistem["Sistem Perpustakaan Digital - Lingkup Library"]
        UC01["Melihat beranda dan katalog"]
        UC02["Mencari, memfilter, dan melihat detail buku"]
        UC03["Masuk atau mendaftar akun"]
        UC04["Melihat riwayat peminjaman sendiri"]
        UC05["Mengelola kategori"]
        UC06["Mengelola buku dan sampul"]
        UC07["Memantau dan memperbarui stok"]
        UC08["Mengelola anggota"]
        UC09["Mencatat peminjaman"]
        UC10["Mencatat pengembalian"]
        UC11["Melihat laporan perpustakaan"]
        UC12["Mengakses portal administrator"]
    end

    PUB --> UC01
    PUB --> UC02
    PUB --> UC03
    MEM --> UC03
    MEM --> UC04
    MEM --> UC11
    OFF --> UC03
    OFF --> UC05
    OFF --> UC06
    OFF --> UC07
    OFF --> UC08
    OFF --> UC09
    OFF --> UC10
    OFF --> UC11
    SA --> UC05
    SA --> UC06
    SA --> UC07
    SA --> UC08
    SA --> UC09
    SA --> UC10
    SA --> UC11
    SA --> UC12
    UC04 --> UC03
    UC09 --> UC03
    UC10 --> UC03
```

**Tabel 3.4 Skenario use case utama**

| Kode | Use case | Aktor | Alur utama | Kegagalan | Hasil |
| --- | --- | --- | --- | --- | --- |
| UC-01 | Cari dan lihat katalog | Publik | Cari/pilih kategori, buka detail | Data tidak ditemukan | Buku tampil dengan stok, penulis, ISBN, harga |
| UC-02 | Tambah/ubah buku | Petugas, Superadmin | Isi formulir, unggah sampul, simpan | Validasi/kategori/sampul gagal; stok di bawah salinan dipinjam | Buku tersimpan dan tampil |
| UC-03 | Catat peminjaman | Petugas, Superadmin | Pilih anggota, buku, jatuh tempo, simpan | Stok habis, anggota nonaktif, tanggal tidak valid | Pinjaman aktif, stok -1, biaya dihitung |
| UC-04 | Catat pengembalian | Petugas, Superadmin | Loans, Return, konfirmasi | Sudah kembali, stok = total, data tidak ada | Status returned, denda dihitung, stok +1 |
| UC-05 | Arsip/hapus buku | Petugas, Superadmin | Remove/Delete, konfirmasi | Pinjaman aktif atau riwayat pinjaman | Masuk trash atau terhapus permanen |
| UC-06 | Lihat laporan | Petugas, Superadmin | Buka dasbor, pilih rentang tanggal | Rentang terbalik ditolak 400 | Ringkasan, tren, buku/kategori populer tampil |

## 3.6 Entity Relationship Diagram dan Kamus Data

Skema Library meliputi `categories`, `books`, `members`, dan `loans`. `identity.users` dirujuk logis melalui `members.user_id`; foreign key-nya dihapus migration `1795585487539-library_update-member`. Relasi kategori-buku, anggota-pinjaman, dan buku-pinjaman memakai `ON DELETE RESTRICT`.

**Gambar 3.2 Entity Relationship Diagram modul Library**

```mermaid
erDiagram
    USERS ||..o| MEMBERS : "user_id (referensi logis)"
    CATEGORIES ||--o{ BOOKS : "category_id"
    MEMBERS ||--o{ LOANS : "member_id"
    BOOKS ||--o{ LOANS : "book_id"

    USERS {
        uuid id PK
    }

    CATEGORIES {
        uuid id PK
        varchar name
        timestamptz deleted_at
    }

    BOOKS {
        uuid id PK
        uuid category_id FK
        varchar title
        varchar author
        int stock_total
        int stock_available
        int price
        int fine_price
        timestamptz deleted_at
    }

    MEMBERS {
        uuid id PK
        uuid user_id UK
        varchar code UK
        varchar name
        bool active
        timestamptz deleted_at
    }

    LOANS {
        uuid id PK
        uuid member_id FK
        uuid book_id FK
        timestamptz borrowed_at
        timestamptz due_at
        timestamptz returned_at
        loan_status_enum status
        int cost
        int fine_charges
    }
```

Nama kolom fisik memakai *snake_case* sesuai migration TypeORM.

**Tabel 3.5 Kamus data tabel categories**

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | uuid | PK; default `uuid_generate_v4()` |
| name | varchar | Not null |
| description | text | Nullable |
| created_at, updated_at | timestamptz | Not null; default now() |
| deleted_at | timestamptz | Nullable; soft delete |

**Tabel 3.6 Kamus data tabel books**

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | uuid | PK |
| category_id | uuid | FK categories.id, RESTRICT, indeks |
| title, author | varchar | Not null |
| subtitle, isbn, publisher, published_place, edition, language, cover, shelf_location | varchar | Nullable |
| published_year, pages | int | Nullable |
| description | text | Nullable |
| stock_total | int | Not null |
| stock_available | int | Not null; check 0..stock_total |
| price, fine_price | int | Nullable; null = gratis/tidak diatur |
| created_at, updated_at | timestamptz | Not null |
| deleted_at | timestamptz | Nullable; soft delete |

**Tabel 3.7 Kamus data tabel members**

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | uuid | PK |
| user_id | uuid | Nullable, unik; FK ke identity.users dihapus |
| code | varchar | Not null, unik; `MBR-YYYYMMDD-NNNN` dari UI |
| name | varchar | Not null |
| email, phone, address | varchar/text | Nullable |
| active | bool | Not null, default true; nonaktif ditolak saat pinjam |
| created_at, updated_at | timestamptz | Not null |
| deleted_at | timestamptz | Nullable; soft delete |

**Tabel 3.8 Kamus data tabel loans**

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | uuid | PK |
| member_id, book_id | uuid | FK members.id/books.id, RESTRICT, indeks |
| borrowed_at, due_at | timestamptz | Not null |
| returned_at | timestamptz | Nullable |
| status | library.loan_status_enum | Not null, indeks; active/returned |
| handled_by | varchar | Nullable; petugas |
| cost, fine_charges | int | Nullable; simulasi biaya/denda |
| created_at, updated_at | timestamptz | Not null |

Check constraint: active memiliki `returned_at` null, returned memilikinya tidak null. Loans tanpa `deleted_at`; hapus buku/anggota berriwayat ditolak 409.

## 3.7 Arsitektur Sistem dan Alur Request-Response

Sistem terdiri atas klien React, aplikasi NestJS (guard, ValidationPipe, controller, service, ResponseInterceptor), dan data PostgreSQL, Redis, serta storage S3. Nginx melayani frontend dan meneruskan request API. Redis/BullMQ dipakai untuk cache/antrean; SMTP dan Firebase untuk notifikasi.

**Gambar 3.3 Urutan request-response katalog publik**

```mermaid
sequenceDiagram
    autonumber
    actor Pengunjung
    participant Web as Frontend React
    participant API as API NestJS
    participant Pipe as ValidationPipe
    participant Ctrl as BookController
    participant Svc as BookService
    participant DB as PostgreSQL

    Pengunjung->>Web: Buka /catalog dan cari
    Web->>API: GET /library/books?search=title:hobbit&page=1&limit=12
    API->>Pipe: Validasi ResourceQueryDto
    Pipe-->>API: Query valid
    API->>Ctrl: findMany(query)
    Ctrl->>Svc: findMany(ResourceQuery)
    Svc->>DB: SELECT books join categories, filter, pagination
    DB-->>Svc: Baris dan total
    Svc-->>Ctrl: items, page, limit, totalItems, totalPages
    Ctrl-->>API: Data daftar buku
    API-->>Web: Envelope statusCode, message, data
    Web-->>Pengunjung: Render kartu dan jumlah hasil
```

Katalog memakai NoAuth. Peminjaman memerlukan JWT dan `library:loan:create`: service membuka transaksi, mengunci buku (`pessimistic_write`), memeriksa stok dan anggota, menghitung biaya, mengurangi stok, lalu menyimpan Loan; kegagalan membatalkan transaksi.

**Gambar 3.4 Urutan request-response peminjaman transaksional**

```mermaid
sequenceDiagram
    autonumber
    actor Petugas
    participant Web as Frontend React
    participant Guard as JWT dan Permission Guard
    participant API as LoanController
    participant Svc as LoanService
    participant DB as PostgreSQL

    Petugas->>Web: Isi Borrow Book dan simpan
    Web->>Guard: POST /library/loans dengan access token
    Guard->>Guard: Validasi JWT dan izin library:loan:create
    Guard-->>Web: 401/403 bila gagal
    Guard->>API: Lanjutkan bila valid
    API->>Svc: borrow(dto, nama petugas)
    Svc->>Svc: Tolak jatuh tempo lampau
    Svc->>DB: BEGIN, kunci baris buku
    DB-->>Svc: Buku terkunci
    Svc->>Svc: Tolak stok habis/anggota nonaktif
    Svc->>DB: Kurangi stock_available, simpan Loan, COMMIT
    DB-->>Svc: Loan tersimpan
    Svc-->>API: Data peminjaman
    API-->>Web: Envelope sukses
    Web-->>Petugas: Toast sukses, daftar diperbarui
```

Pelanggaran DTO menghasilkan 400; aturan domain (stok habis, anggota nonaktif, pengembalian ganda, hapus terblokir) menghasilkan 409 melalui ExceptionFilter; data tidak ditemukan menghasilkan 404.

## 3.8 Perancangan Antarmuka

Antarmuka dipisahkan untuk publik, anggota, petugas, dan superadmin. Prinsipnya: grid responsif, kartu buku, tabel yang dapat dicari/diurutkan, dialog formulir dan konfirmasi, toast, badge stok, serta empty/loading state. Dasbor petugas menampilkan ringkasan, tren, kategori populer, dan buku populer.

**Tabel 3.9 Rancangan halaman utama modul Library**

| Halaman | Jalur | Pengguna | Isi | Aksi |
| --- | --- | --- | --- | --- |
| Beranda | `/` | Publik | Hero, buku populer/terbaru, kategori populer | Buka katalog, My loans |
| Katalog | `/catalog` | Publik | Pencarian, filter kategori, grid, pagination | Lihat detail |
| Detail buku | Dialog katalog | Publik | Sampul, penulis, ISBN, kategori, stok, harga, rak, deskripsi | Tutup |
| My loans | `/loans` | Anggota | Pinjaman pribadi: buku, tanggal, biaya, status | Pagination |
| My Member | `/profile/member` | Anggota | Kartu keanggotaan atau empty state | Lihat informasi |
| Dashboard | `/officer` | Petugas, Superadmin | Ringkasan, rentang tanggal, tren, kategori/buku populer | Ubah rentang, hapus filter |
| Categories | `/officer/library/categories` | Petugas, Superadmin | Tabel, pencarian, Active/Trash, pagination | Create, Edit, Remove, Restore, Delete |
| Books | `/officer/library/books` | Petugas, Superadmin | Buku, sampul, kategori, ISBN, harga, denda, stok | Create, View, Edit, Update stock, Remove, Restore, Delete |
| Stock | `/officer/library/stock` | Petugas, Superadmin | Stok, progress bar, filter All/Out/Low | View, Update stock |
| Members | `/officer/library/members` | Petugas, Superadmin | Anggota, kode, nama, surel, telepon, status | Create, Edit, Remove, Restore, Delete |
| Loans | `/officer/library/loans` | Petugas, Superadmin | Pinjaman, tab All/Active/Overdue/Returned, pencarian | Borrow book, Return |

Referensi visual: `docs/images/landing-page.jpeg`, `catalog-page.jpeg`, `stock-page.jpeg`, `report-page.jpeg`. Audit responsif menyeluruh ditandai `[PERLU DILENGKAPI]`.

---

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

---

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

---

# DAFTAR PUSTAKA

Anderson, D. J. (2010). *Kanban: Successful evolutionary change for your technology business*. Blue Hole Press.

Diaz-adrianz. (2026). *Pawstaka* [Repositori GitHub]. https://github.com/Diaz-adrianz/pawstaka

Docker. (n.d.). *Dockerfile reference*. Docker Docs. https://docs.docker.com/reference/dockerfile/

Docker. (n.d.). *Docker Compose overview*. Docker Docs. https://docs.docker.com/compose/

Fielding, R. T. (2000). *Architectural styles and design of network-based software architectures* [Disertasi doktoral, University of California, Irvine]. https://www.ics.uci.edu/~fielding/pubs/dissertation/top.htm

GitHub Docs. (n.d.). *About Projects*. https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-projects

Jest. (n.d.). *Jest documentation*. https://jestjs.io/docs/getting-started

NestJS. (n.d.). *NestJS documentation*. https://docs.nestjs.com/

Nginx. (n.d.). *Nginx documentation*. https://nginx.org/en/docs/

Playwright. (n.d.). *Playwright documentation*. https://playwright.dev/docs/intro

PostgreSQL Global Development Group. (n.d.). *PostgreSQL 18 documentation*. https://www.postgresql.org/docs/18/

React. (n.d.). *React documentation*. https://react.dev/

Tailwind CSS. (n.d.). *Tailwind CSS documentation*. https://tailwindcss.com/docs

TanStack. (n.d.). *TanStack Query documentation*. https://tanstack.com/query/latest/docs/framework/react/overview

TanStack. (n.d.). *TanStack Table documentation*. https://tanstack.com/table/latest/docs/introduction

TypeORM. (n.d.). *TypeORM documentation*. https://typeorm.io/

Vite. (n.d.). *Vite guide*. https://vite.dev/guide/

Certbot. (n.d.). *Certbot documentation*. https://certbot.eff.org/docs/

CASL. (n.d.). *CASL documentation*. https://casl.js.org/v6/en/

Redis. (n.d.). *Redis documentation*. https://redis.io/docs/latest/

BullMQ. (n.d.). *BullMQ documentation*. https://docs.bullmq.io/

---

# LAMPIRAN

## Lampiran A. Berkas Kunci Repositori

**Tabel A.1 Berkas kunci yang menjadi dasar laporan**

| Lokasi | Peran |
| --- | --- |
| `docs/01-overview.md` | Fitur wajib, pengguna, aturan bisnis |
| `docs/02-plan.md` | Rencana per task dan kriteria verifikasi |
| `docs/03-lecture.md` | Anggota, rubrik, status deliverable |
| `docs/04-development.md` | Setup, arsitektur, alur request, konvensi |
| `docs/05-deployment.md` | Deployment VPS, Nginx, HTTPS, backup, operasi |
| `docs/06-testing-plan.md` | Rencana unit test dan E2E |
| `docs/07-testing.md` | Panduan pengujian |
| `server/src/modules/library/` | Entity, enum, controller, service, DTO, exception, spec |
| `server/src/database/default/migrations/` | Empat migration, termasuk skema Library dan harga |
| `server/src/database/default/seeds/` | Seeder peran, pengguna, permission, notifikasi, kategori, buku |
| `web/src/features/library/` | Feature slice API, komponen, hook, schema, tipe |
| `web/src/app/routes/` | Routing publik, auth, portal petugas dan admin |
| `web/e2e/` | Suite Playwright, helper, setup login, global setup |
| `docker-compose.yml` | Orkestrasi postgres, redis, server, web |
| `server/Dockerfile`, `web/Dockerfile`, `web/nginx.conf` | Kontainerisasi |
| `docs/snapshots/` | Snapshot unit test, coverage, E2E 17 Desember 2026 |

## Lampiran B. Snapshot Hasil Pengujian

**Tabel B.1 Berkas snapshot pengujian**

| Berkas | Isi |
| --- | --- |
| `docs/snapshots/2026-12-17-unit-test.txt` | 5 suite lulus, 69 test lulus |
| `docs/snapshots/2026-12-17-unit-coverage.txt` | Statements 96,35%, branches 86,36%, functions 82,6%, lines 96,66% |
| `docs/snapshots/2026-12-17-e2e-test.txt` | 48 test, 46 lulus, 2 gagal (OB-13, OM-03) |
| `docs/snapshots/2026-12-17-e2e-retry.txt` | Retry 4 test: 3 lulus, 1 gagal (OB-13) |

## Lampiran C. Ringkasan Data yang Belum Lengkap

Daftar lengkap: `docs/report/daftar-data-belum-lengkap.md`. `[PERLU DILENGKAPI]` menandai data yang belum ditemukan, belum terverifikasi, atau belum dikerjakan.

**Tabel C.1 Daftar data yang belum lengkap**

| Kategori | Data belum lengkap | Tindakan |
| --- | --- | --- |
| Proyek | Konfigurasi GitHub Projects, kolom, WIP, otomasi | API 404/`gh` tidak ada; perlu tangkapan layar/ekspor |
| Proyek | Peran formal, jam kerja, catatan rapat | Konfirmasi tim |
| Deliverable | Proposal; use case/ERD terpisah; laporan PDF; slide; video; akun demo LMS | Belum dicentang di `docs/03-lecture.md` |
| Deployment | IP VPS, DNS, host API yang resolve; detail/validasi HTTPS | Hanya HTTP 200 terverifikasi |
| Deployment | Bukti `docker compose build`/`up` bersih | Tidak dijalankan; uji lokal |
| Pengujian | Perbaikan OB-13; stabilisasi OM-03; peringatan React | OB-13 gagal; OM-03 flaky |
| Pengujian | Uji konkurensi DB nyata, beban, keamanan, aksesibilitas | Di luar cakupan |
| Kontribusi | Pemetaan formal nama ke Git; tugas non-kode | Disusun dari username/email Git; konfirmasi tim |
