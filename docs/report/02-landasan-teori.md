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
