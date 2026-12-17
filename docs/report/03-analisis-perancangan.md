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
