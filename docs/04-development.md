# Panduan Pengembangan

Panduan setup lokal, arsitektur, dan konvensi kode Pawstaka.

**Audiens:** developer yang memelihara atau menambah fitur.

## Daftar Isi

- [Prasyarat](#prasyarat)
- [Setup Lokal](#setup-lokal)
  - [Environment Server](#environment-server)
  - [Environment Web](#environment-web)
  - [Database](#database)
  - [Menjalankan Aplikasi](#menjalankan-aplikasi)
- [Perintah Harian](#perintah-harian)
- [Arsitektur Backend](#arsitektur-backend)
  - [Alur Request](#alur-request)
  - [Module Domain](#module-domain)
  - [Response dan Query](#response-dan-query)
  - [Access Control](#access-control)
  - [Aturan Domain](#aturan-domain)
- [Database](#database)
  - [Schema](#schema)
  - [Migration dan Seeder](#migration-dan-seeder)
- [Arsitektur Frontend](#arsitektur-frontend)
  - [Route dan Portal](#route-dan-portal)
  - [Feature Slice](#feature-slice)
  - [Data dan Autentikasi](#data-dan-autentikasi)
- [Konvensi](#konvensi)
- [Troubleshooting](#troubleshooting)

## Prasyarat

- Node.js 20+
- npm 10+
- PostgreSQL
- Redis
- S3-compatible object storage
- Docker dan Docker Compose, opsional

## Setup Lokal

```bash
cd server && npm ci
cd ../web && npm ci
```

```bash
cp .env.example .env
cp server/.env.example server/.env
cp web/.env.example web/.env
```

`.env` di root dipakai Docker Compose. Server dan web membaca file masing-masing.

### Environment Server

| Variabel | Keterangan |
| --- | --- |
| `APP_MODE` | `development` atau `production` |
| `APP_PORT` | Port API, default `5001` |
| `APP_ORIGIN` | URL publik API |
| `APP_CLIENT_DEFAULT_ORIGIN` | Origin web untuk CORS |
| `AUTH_JWT_ACCESS_SECRET` | Secret access token |
| `AUTH_JWT_ACCESS_EXPIRE` | Umur access token (detik) |
| `AUTH_JWT_REFRESH_SECRET` | Secret refresh token |
| `AUTH_JWT_REFRESH_EXPIRE` | Umur refresh token (detik) |
| `AUTH_JWT_ISSUER` | Issuer JWT |
| `DATABASE_DEFAULT_*` | Koneksi PostgreSQL |
| `REDIS_DEFAULT_*` | Koneksi Redis cache |
| `QUEUE_DEFAULT_REDIS_*` | Koneksi Redis BullMQ |
| `CACHE_TTL` | TTL cache |
| `LOGGER_PATH` | Direktori log, akhiri `/` |
| `MAILER_DEFAULT_*` | Konfigurasi SMTP |
| `S3_DEFAULT_*` | Endpoint, kredensial, dan bucket S3 |
| `FIREBASE_DEFAULT_SERVICEACCOUNT_PATH` | Path service account Firebase |
| `SEED_USERS_PASSWORD` | Password akun demo |

Catatan:

- Semua nilai divalidasi saat boot. Nilai tidak valid menghentikan aplikasi.
- `APP_ORIGIN` dan `APP_CLIENT_DEFAULT_ORIGIN` harus URL lengkap.
- Hanya `APP_CLIENT_DEFAULT_ORIGIN` yang lolos CORS.
- `LOGGER_PATH` harus berakhir `/`.
- Compose memetakan PostgreSQL ke `127.0.0.1:5503`; instalasi lokal biasanya `5432`.
- Redis Compose dipetakan ke port host acak. Untuk hot reload, jalankan Redis lokal atau hapus mapping tersebut.

### Environment Web

| Variabel | Keterangan |
| --- | --- |
| `VITE_API_URL` | Base URL API, wajib |
| `VITE_SITE_URL` | URL publik web untuk canonical, sitemap, dan robots |
| `VITE_FIREBASE_*` | Konfigurasi Firebase untuk push notification |

Vite membaca environment saat build. Restart dev server atau build ulang setelah mengubah `.env`.

### Database

Contoh menjalankan PostgreSQL dan Redis lokal:

```bash
docker run --name pawstaka-postgres \
  -e POSTGRES_USER=pawstaka \
  -e POSTGRES_PASSWORD=pawstaka \
  -e POSTGRES_DB=pawstaka_dev \
  -p 5432:5432 -d postgres:18

docker run --name pawstaka-redis -p 6379:6379 -d redis:7-alpine
```

Sesuaikan `server/.env` dengan kredensial tersebut.

```bash
cd server
DB=default npm run typeorm:migration:run
SEED_USERS_PASSWORD='password-lokal' DB=default npm run typeorm:seed:run
```

Seeder membuat role, permission, akun demo, template notifikasi, kategori, dan buku contoh.

### Menjalankan Aplikasi

```bash
# terminal 1
cd server && npm run start:dev

# terminal 2
cd web && npm run dev
```

| Layanan | URL |
| --- | --- |
| Web | `http://localhost:5173` |
| API | `http://localhost:5001` |
| Health check | `http://localhost:5001/health` |

## Perintah Harian

| Lokasi | Perintah | Fungsi |
| --- | --- | --- |
| `server` | `npm run start:dev` | API watch mode |
| `server` | `npm run build` | Compile TypeScript |
| `server` | `DB=default npm run typeorm:migration:run` | Jalankan migration |
| `server` | `DB=default NAME=nama npm run typeorm:migration:generate` | Generate migration |
| `server` | `SEED_USERS_PASSWORD=... DB=default npm run typeorm:seed:run` | Jalankan seeder |
| `web` | `npm run dev` | Dev server Vite |
| `web` | `npm run typecheck` | Pemeriksaan TypeScript |
| `web` | `npm run lint` | ESLint |
| `web` | `npm run build:prod` | Build produksi |

## Arsitektur Backend

```text
server/src/
├── common/       # decorator, filter, pipe, ResourceService
├── config/       # validasi environment dengan zod
├── database/     # datasource, migration, seeder
├── infra/        # cache, logger, event, store, websocket, health
├── lib/          # mailer, queue, Redis, S3, Firebase
├── modules/      # auth, identity, access-control, library, notification, audit, storage
└── shared/       # DTO, class, dan util bersama
```

### Alur Request

```text
Request
  -> Middleware
  -> JwtAccessGuard -> RolesGuard -> PermissionGuard
  -> ValidationPipe
  -> Controller -> Service -> Repository/DataSource
  -> ResponseInterceptor -> ExceptionFilter
```

Guard dan pipe didaftarkan global di `server/src/app.module.ts`.

### Module Domain

| Module | Tanggung jawab |
| --- | --- |
| `auth` | Sign in, sign up, refresh, sign out, session |
| `identity` | User, profile, token |
| `access-control` | Role, permission, CASL |
| `library` | Kategori, buku, anggota, peminjaman, laporan |
| `notification` | Template, delivery, message, push token |
| `audit` | Activity log |
| `storage` | Upload objek S3 |

### Response dan Query

Semua response dibungkus `ResponseInterceptor`:

```json
{ "statusCode": 200, "message": "success", "data": {} }
```

Endpoint list mengembalikan `items`, `page`, `limit`, `totalItems`, dan `totalPages`.

Query list memakai format:

```text
field:value1,value2;field2:value
```

| Parameter | Contoh |
| --- | --- |
| `eq` | `?eq=categoryId:UUID` |
| `neq` | `?neq=status:returned` |
| `lt`, `lte`, `gt`, `gte` | `?gte=stockAvailable:1` |
| `in`, `nin` | `?in=categoryId:UUID1,UUID2` |
| `search` | `?search=title:hobbit` |
| `order` | `?order=title:asc` |
| `trash` | `?trash=true` |
| `page`, `limit` | `?page=2&limit=10` |

Gunakan `store.buildResourceQuery().addFromDto(query)` pada endpoint list agar condition permission ikut diterapkan.

### Access Control

Permission memiliki tiga bagian:

```text
library:<resource>:<action>
```

Contoh: `library:book:create`, `library:loan:return`, `library:report:read`.

```ts
@Permission('library:book:create')
@Post()
create(@Body() dto: CreateBookDto) {}
```

Sumber data role dan permission:

- `server/src/database/default/data/access-control/roles.data.ts`
- `server/src/database/default/data/access-control/permissions.data.ts`
- `server/src/database/default/data/identity/users.data.ts`

`loan:read` memiliki condition `member.userId = {{actor.id}}`, sehingga anggota hanya melihat peminjamannya sendiri.

### Aturan Domain

- `stockAvailable` tidak boleh negatif atau melebihi `stockTotal`.
- Status peminjaman harus konsisten dengan `returnedAt`.
- Perubahan stok berjalan dalam transaksi dan row lock `pessimistic_write`.
- Buku dengan peminjaman aktif tidak dapat diarsipkan.
- Buku atau anggota dengan riwayat peminjaman tidak dapat dihapus permanen.
- Kategori yang masih memiliki buku tidak dapat diarsipkan atau dihapus.
- Sampul disimpan sebagai object key S3; URL publik dihitung melalui `coverUrl`.

## Database

### Schema

| Schema | Tabel utama |
| --- | --- |
| `access_control` | `roles`, `permissions`, `role_users`, `role_permissions` |
| `identity` | `users`, `profiles`, `tokens` |
| `auth` | `sessions` |
| `library` | `categories`, `books`, `members`, `loans` |
| `notification` | `deliveries`, `messages`, `push_tokens`, `templates` |
| `audit` | `activities` |

ID menggunakan UUID. Waktu menggunakan `timestamptz`. Data master perpustakaan memakai `deleted_at`.

### Migration dan Seeder

```bash
cd server
DB=default NAME=nama-perubahan npm run typeorm:migration:generate
DB=default npm run typeorm:migration:run
SEED_USERS_PASSWORD=... DB=default npm run typeorm:seed:run
```

- Periksa file hasil generate di `server/src/database/default/migrations/`.
- Jangan memakai `synchronize: true`.
- Seeder harus idempotent; gunakan pengecekan data atau `orIgnore()`.
- Data seed statis berada di `server/src/database/default/data/`.
- Seeder user dilewati jika `SEED_USERS_PASSWORD` kosong.

## Arsitektur Frontend

```text
web/src/
├── app/routes/   # home, auth, admin, officer
├── components/   # UI dan shared component
├── config/       # env dan portal
├── features/     # feature slice per domain
├── lib/          # axios, react-query, resource-query, CASL, SEO
├── stores/       # zustand
└── utils/
```

### Route dan Portal

| Path | Akses | Isi |
| --- | --- | --- |
| `/` | Publik | Beranda |
| `/catalog` | Publik | Katalog dan detail buku |
| `/loans` | Login | Peminjaman sendiri |
| `/profile`, `/settings`, `/notifications` | Login | Profil, sesi, preferensi |
| `/admin/*` | `portal:administrator:access` | IAM dan activity log |
| `/officer/*` | `portal:officer:access` | Dashboard dan operasional |

`AuthRoute` memeriksa login. `CanRoute` dan `Can` memeriksa ability CASL.

### Feature Slice

```text
features/<domain>/
├── api/          # client API, query key, mutation
├── components/   # list, form dialog, actions
├── hooks/        # hook mutation
├── schemas/      # validasi yup
├── types/        # tipe data
└── index.ts      # public export
```

Contoh: `library/features/book`, `library/features/loan`, `library/features/report`.

### Data dan Autentikasi

- Gunakan TanStack Query dan query key per domain.
- Mutation menginvalidasi list, detail, stok, dan laporan terkait.
- `useResourceQuery` mengelola filter, pencarian, urutan, dan pagination.
- `api.client.ts` mengirim access token, memakai refresh cookie, dan mencoba refresh saat `401`.
- Refresh cookie memakai `secure: true`; login produksi memerlukan HTTPS.
- SEO memakai `useSeo`; build menghasilkan HTML statis, `sitemap.xml`, dan `robots.txt`.
- `VITE_SITE_URL` harus benar sebelum build.

## Konvensi

- Jangan menambah dependency tanpa kebutuhan jelas.
- Pisahkan controller, service, DTO, dan entity.
- Validasi input dengan DTO dan `class-validator`.
- Gunakan `@Permission` pada endpoint non-publik.
- Jangan ekspos password, token, atau secret.
- Gunakan soft delete untuk data master.
- Gunakan transaksi dan row lock untuk perubahan stok.
- Pertahankan copy UI dalam bahasa Inggris.
- Jangan commit `.env`, service account, atau kredensial S3.

## Troubleshooting

| Gejala | Penyebab umum | Tindakan |
| --- | --- | --- |
| Server berhenti saat boot | Environment tidak valid | Baca pesan `[nama.config] validation failed` |
| `Blocked CORS request` | Origin tidak cocok | Samakan `APP_CLIENT_DEFAULT_ORIGIN` |
| Login lalu logout | Cookie refresh gagal | Gunakan HTTPS dan origin yang benar |
| Migration gagal | Database belum aktif | Cek koneksi dan migration `init` |
| Akun demo tidak ada | `SEED_USERS_PASSWORD` kosong | Set variabel dan jalankan seeder |
| Sampul tidak tampil | Public endpoint S3 salah | Cek endpoint dan bucket policy |
| List kosong | Filter atau condition permission | Cek query dan role |
