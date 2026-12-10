# Panduan Deployment

Deploy Pawstaka ke VPS Linux dengan Docker Compose, Nginx, dan HTTPS dari Certbot.

**Audiens:** operator atau developer server produksi.

## Daftar Isi

- [Topologi](#topologi)
- [Prasyarat](#prasyarat)
- [DNS](#dns)
- [Environment](#environment)
- [Build dan Jalankan](#build-dan-jalankan)
- [Nginx dan Certbot](#nginx-dan-certbot)
- [Operasional](#operasional)
- [Keamanan](#keamanan)
- [Troubleshooting](#troubleshooting)

## Topologi

```text
Internet
  -> Nginx host :80/:443
     -> web container  127.0.0.1:5502 -> Nginx static :80
     -> server container 127.0.0.1:5501 -> NestJS :5001
        -> postgres container :5432
        -> redis container :6379
        -> S3-compatible object storage
```

| Service | Alamat host |
| --- | --- |
| `web` | `127.0.0.1:5502` |
| `server` | `127.0.0.1:5501` |
| `postgres` | `127.0.0.1:5503` |

Redis hanya dipakai antar-container. Mapping `ports: - '6379'` mempublikasikan Redis ke port host acak; hapus mapping tersebut atau tutup lewat firewall.

## Prasyarat

- VPS Linux dengan Docker Engine dan Docker Compose v2.
- Domain web dan API, misalnya `pawstaka.example.com` dan `api.pawstaka.example.com`.
- Akses DNS untuk record `A`/`AAAA`.
- Bucket S3-compatible, kredensial SMTP, dan service account Firebase bila memakai push.
- Port `22`, `80`, dan `443` terbuka.

## DNS

```text
pawstaka.example.com      A   <IP_VPS>
api.pawstaka.example.com  A   <IP_VPS>
```

Tambahkan `AAAA` jika memakai IPv6. Tunggu propagasi DNS sebelum Certbot.

## Environment

| File | Dibaca oleh | Waktu |
| --- | --- | --- |
| `.env` | Docker Compose | Saat compose dijalankan |
| `server/.env` | Container server | Runtime |
| `web/.env` | Build Vite | Saat image web dibangun |

### `.env` Root

```dotenv
POSTGRES_USER=pawstaka
POSTGRES_PASSWORD=ganti-password-kuat
POSTGRES_DB=pawstaka
```

### `server/.env`

```bash
cp server/.env.example server/.env
```

Ubah nilai produksi berikut:

| Variabel | Nilai |
| --- | --- |
| `APP_MODE` | `production` |
| `APP_ORIGIN` | `https://api.pawstaka.example.com` |
| `APP_CLIENT_DEFAULT_ORIGIN` | `https://pawstaka.example.com` |
| `DATABASE_DEFAULT_*` | Samakan dengan `POSTGRES_*`; host `postgres`, port `5432` |
| `REDIS_DEFAULT_*`, `QUEUE_DEFAULT_REDIS_*` | Host `redis`, port `6379` |
| `AUTH_JWT_*` | Secret acak panjang |
| `MAILER_DEFAULT_*` | Kredensial SMTP; sender email harus valid |
| `S3_DEFAULT_*` | Endpoint, bucket, dan kredensial S3 |
| `SEED_USERS_PASSWORD` | Password akun demo yang kuat |
| `LOGGER_PATH` | `logs/` |

Catatan:

- `APP_CLIENT_DEFAULT_ORIGIN` harus persis origin web. CORS hanya mengizinkan satu origin.
- `LOGGER_PATH` harus diakhiri `/`.
- URL sampul = `S3_DEFAULT_PUBLIC_ENDPOINT` + bucket + object key.
- Refresh cookie memakai `secure: true`; HTTPS wajib.
- `SEED_USERS_PASSWORD` hanya dipakai saat akun dibuat. Seeder memakai `orIgnore`, jadi mengubahnya tidak mengubah password lama.

### `web/.env`

```dotenv
VITE_API_URL=https://api.pawstaka.example.com
VITE_SITE_URL=https://pawstaka.example.com
```

Keduanya dibaca saat build. Build ulang web setelah mengubahnya. `VITE_SITE_URL` memengaruhi canonical, `sitemap.xml`, dan `robots.txt`.

Jika memakai push notification, isi `VITE_FIREBASE_*` sesuai `web/.env.example`.

### Secret

```bash
mkdir -p server/secrets
# salin service account ke server/secrets/service-account.json

chmod 600 .env server/.env web/.env server/secrets/service-account.json
```

Jangan commit `.env`, service account, atau kredensial S3.

## Build dan Jalankan

```bash
git clone git@github.com:Diaz-adrianz/pawstaka.git
cd pawstaka
git checkout main

docker compose build
docker compose up -d
```

Saat container server mulai, entrypoint menjalankan migration, seeder, lalu `node dist/main.js`.

```bash
docker compose ps
curl http://127.0.0.1:5501/health
docker compose logs -f server
```

Login memakai `superadmin`, `officer`, atau `member` dengan password `SEED_USERS_PASSWORD`.

## Nginx dan Certbot

Install Nginx dan Certbot:

```bash
sudo apt update
sudo apt install -y nginx certbot python3-certbot-nginx
```

Buat `/etc/nginx/sites-available/pawstaka`:

```nginx
server {
    listen 80;
    server_name pawstaka.example.com;

    location / {
        proxy_pass http://127.0.0.1:5502;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

server {
    listen 80;
    server_name api.pawstaka.example.com;

    location / {
        proxy_pass http://127.0.0.1:5501;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

Aktifkan dan terbitkan sertifikat:

```bash
sudo ln -sf /etc/nginx/sites-available/pawstaka /etc/nginx/sites-enabled/pawstaka
sudo nginx -t
sudo systemctl reload nginx

sudo certbot --nginx \
  -d pawstaka.example.com \
  -d api.pawstaka.example.com \
  --redirect
```

Cek renewal:

```bash
sudo certbot renew --dry-run
```

Jangan meneruskan port `5501`, `5502`, atau `5503` langsung ke internet.

## Operasional

### Log dan Restart

```bash
docker compose logs -f server
docker compose logs -f web
docker compose restart server
```

Log aplikasi juga tersedia di `server/logs/`.

### Update dan Rollback

```bash
git pull
docker compose build
docker compose up -d
```

```bash
git checkout <tag-atau-commit-stabil>
docker compose build
docker compose up -d
```

Backup database sebelum update yang mengubah schema. Migration berjalan otomatis saat server start. Migration tidak otomatis dibatalkan; pulihkan backup atau revert eksplisit:

```bash
docker compose exec server npx typeorm migration:revert -d dist/database/default/datasource.js
```

### Backup dan Restore

```bash
docker compose exec -T postgres \
  pg_dump -U pawstaka -d pawstaka --clean --if-exists \
  > backup-$(date +%F).sql
```

Restore menimpa data. Lakukan hanya setelah backup dan konfirmasi.

```bash
cat backup-2026-01-01.sql | \
  docker compose exec -T postgres psql -U pawstaka -d pawstaka
```

Pertahankan volume `postgres-data`, `redis-data`, `server/logs`, dan bucket S3. Jangan jalankan `docker compose down -v` di produksi.

## Keamanan

- Hanya `22`, `80`, dan `443` terbuka ke internet.
- PostgreSQL dan Redis tidak dapat diakses publik.
- Hapus mapping Redis `ports: - '6379'` di produksi.
- `.env`, secret JWT, kredensial S3, dan service account tidak masuk Git.
- Password database, JWT, SMTP, dan akun demo kuat.
- HTTPS aktif dan sertifikat valid.
- `APP_CLIENT_DEFAULT_ORIGIN` hanya origin web produksi.
- Bucket S3 hanya mengizinkan akses yang diperlukan.
- Backup database terjadwal di luar VPS.
- Log dipantau dan rotasi berjalan.

## Troubleshooting

| Gejala | Penyebab umum | Tindakan |
| --- | --- | --- |
| Server restart terus | Environment atau database bermasalah | Cek `docker compose logs server` |
| `502 Bad Gateway` | Container mati atau port salah | Cek `docker compose ps` dan `5501`/`5502` |
| Web memanggil API salah | `VITE_API_URL` berubah | `docker compose build web && docker compose up -d web` |
| Login gagal | Akses lewat HTTP | Gunakan HTTPS |
| CORS ditolak | Origin tidak cocok | Samakan `APP_CLIENT_DEFAULT_ORIGIN` |
| Sampul tidak muncul | Endpoint S3 salah | Cek `S3_DEFAULT_PUBLIC_ENDPOINT` dan bucket policy |
| Akun demo tidak ada | `SEED_USERS_PASSWORD` kosong | Isi variabel dan jalankan seeder |
| Email tidak terkirim | Kredensial SMTP salah | Cek log dan `MAILER_DEFAULT_*` |
| Database penuh | Volume atau log | Cek `df -h`, `docker system df`, ukuran database |
