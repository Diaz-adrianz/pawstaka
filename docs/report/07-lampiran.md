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
