<p align="center">
  <img src="docs/images/logo.png" alt="Pawstaka" width="120" />
</p>

<h1 align="center">Pawstaka</h1>

<p align="center">
  <strong>Sistem perpustakaan digital untuk katalog, anggota, peminjaman, stok, dan laporan.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white" alt="NestJS" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Docker_Compose-2496ED?logo=docker&logoColor=white" alt="Docker Compose" />
  <img src="https://img.shields.io/badge/Nginx-009639?logo=nginx&logoColor=white" alt="Nginx" />
</p>

<p align="center">
  <a href="#-fitur">Fitur</a> ·
  <a href="#-tangkapan-layar">Tangkapan Layar</a> ·
  <a href="#-teknologi">Teknologi</a> ·
  <a href="#-menjalankan-cepat">Menjalankan</a> ·
  <a href="#-dokumentasi">Dokumentasi</a>
</p>

<p align="center">
  <img src="docs/images/landing-page.jpeg" alt="Halaman beranda Pawstaka" width="100%" />
</p>

## ✨ Fitur

### 📖 Publik dan Anggota

- Beranda dengan buku populer, buku terbaru, dan kategori populer.
- Katalog dengan pencarian judul, penulis, ISBN, filter kategori, dan detail buku.
- Registrasi, login, profil, sesi perangkat, dan notifikasi.
- Halaman **My loans** untuk riwayat peminjaman pribadi.

### 🧑‍💼 Petugas Perpustakaan

- Dashboard laporan: ringkasan koleksi, anggota, peminjaman, keterlambatan, tren, kategori populer, dan buku populer.
- CRUD kategori dengan arsip, restore, dan hapus permanen.
- CRUD buku, termasuk sampul, harga sewa, denda, dan lokasi rak.
- Monitoring stok: semua, habis, dan stok rendah.
- CRUD anggota.
- Peminjaman dan pengembalian buku.

### 🛡️ Superadmin

- Portal administrator untuk akun, role, permission, dan activity log.
- Akses penuh ke portal petugas dan seluruh fitur perpustakaan.

## 📸 Tangkapan Layar

|                                    Katalog                                     |                                   Monitoring Stok                                    |
| :----------------------------------------------------------------------------: | :----------------------------------------------------------------------------------: |
| <img src="docs/images/catalog-page.jpeg" alt="Halaman katalog" width="100%" /> | <img src="docs/images/stock-page.jpeg" alt="Halaman monitoring stok" width="100%" /> |

|                                     Laporan Petugas                                     |                                    Beranda                                     |
| :-------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------: |
| <img src="docs/images/report-page.jpeg" alt="Dashboard laporan petugas" width="100%" /> | <img src="docs/images/landing-page.jpeg" alt="Halaman beranda" width="100%" /> |

## 🧭 Peran Pengguna

| Peran               | Akses                                                       |
| ------------------- | ----------------------------------------------------------- |
| `Superadmin`        | Portal administrator dan portal petugas                     |
| `Officer` (Petugas) | Portal petugas: katalog, stok, anggota, peminjaman, laporan |
| `Member` (Anggota)  | Katalog publik dan riwayat peminjaman sendiri               |

## 📌 Aturan Bisnis

- Buku tidak dapat dipinjam jika `stockAvailable` bernilai 0.
- Peminjaman mengurangi stok secara atomik menggunakan row lock.
- Anggota nonaktif tidak dapat meminjam.
- Tanggal jatuh tempo harus di masa depan.
- Pengembalian menambah stok dan mencegah pengembalian ganda.
- Biaya sewa = harga harian × durasi, minimal satu hari.
- Denda = hari terlambat × denda harian.
- Kategori yang masih memiliki buku tidak dapat diarsipkan atau dihapus.
- Buku atau anggota dengan riwayat peminjaman tidak dapat dihapus permanen.
- Data master menggunakan soft delete; peminjaman tidak.

## 🛠️ Teknologi

| Lapisan           | Teknologi                                               |
| ----------------- | ------------------------------------------------------- |
| Backend           | NestJS 11, TypeORM, PostgreSQL, Redis, BullMQ           |
| Autentikasi       | JWT access token, refresh token cookie `httpOnly`, CASL |
| Storage           | S3-compatible object storage                            |
| Frontend          | React 19, Vite, React Router, TanStack Query/Table      |
| UI                | Tailwind CSS 4, shadcn/ui, Remix Icon                   |
| Form dan validasi | react-hook-form, yup, class-validator, zod              |
| Deployment        | Docker Compose, Nginx, Certbot, HTTPS                   |

## 📁 Struktur Repository

```text
.
├── server/                 # API NestJS
│   ├── src/modules/        # auth, identity, access-control, library
│   ├── src/database/       # migration, seeder, datasource
│   └── src/config/         # validasi environment
├── web/                    # aplikasi React
│   ├── src/app/routes/     # routing publik, admin, petugas
│   └── src/features/       # feature slice per domain
├── docs/                   # dokumentasi dan gambar
├── docker-compose.yml      # PostgreSQL, Redis, server, web
└── .env.example            # variabel Docker Compose
```

## 🚀 Menjalankan Cepat

Panduan lengkap: [docs/04-development.md](docs/04-development.md).

```bash
cp .env.example .env
cp server/.env.example server/.env
cp web/.env.example web/.env
# isi kredensial database, Redis, S3, dan secret JWT

cd server
npm ci
DB=default npm run typeorm:migration:run
SEED_USERS_PASSWORD='ganti-password' DB=default npm run typeorm:seed:run
npm run start:dev
```

```bash
cd web
npm ci
npm run dev
```

| Layanan      | URL                            |
| ------------ | ------------------------------ |
| Web          | `http://localhost:5173`        |
| API          | `http://localhost:5001`        |
| Health check | `http://localhost:5001/health` |

## 👤 Akun Demo

Password mengikuti nilai `SEED_USERS_PASSWORD` saat seeding.

| Username     | Email                    | Peran      |
| ------------ | ------------------------ | ---------- |
| `superadmin` | `superadmin@example.com` | Superadmin |
| `officer`    | `officer@example.com`    | Officer    |
| `member`     | `member@example.com`     | Member     |

## 📚 Dokumentasi

| Dokumen                                     | Isi                                  |
| ------------------------------------------- | ------------------------------------ |
| [01-overview.md](docs/01-overview.md)       | Kebutuhan dan aturan bisnis          |
| [02-plan.md](docs/02-plan.md)               | Rencana implementasi per task        |
| [03-lecture.md](docs/03-lecture.md)         | Ketentuan tugas dan rubrik penilaian |
| [04-development.md](docs/04-development.md) | Setup, arsitektur, dan konvensi      |
| [05-deployment.md](docs/05-deployment.md)   | Deployment VPS, Nginx, dan HTTPS     |

<p align="center">
  <sub>Dibuat untuk tugas Pengembangan Aplikasi Web.</sub>
</p>

