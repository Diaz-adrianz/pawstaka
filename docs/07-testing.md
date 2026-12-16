# Panduan Testing

Cara menulis, menjalankan, dan merawat test server dan web Pawstaka.

**Audiens:** developer yang mengubah modul Library, menambah test baru, atau menjalankan E2E web.

Dokumen ini punya dua bagian: [unit test server](#bagian-1--unit-test-server) dan [E2E web](#bagian-2--e2e-web). Rencana lengkap kasus uji ada di [`06-testing-plan.md`](./06-testing-plan.md).

## Daftar Isi

- [Bagian 1 — Unit Test Server](#bagian-1--unit-test-server)
  - [Ruang Lingkup](#ruang-lingkup)
  - [Menjalankan Test](#menjalankan-test)
  - [Struktur dan Konvensi](#struktur-dan-konvensi)
  - [Anatomi Satu Test](#anatomi-satu-test)
  - [Fixture dan Double](#fixture-dan-double)
  - [Determinisme dan Waktu](#determinisme-dan-waktu)
  - [Failure Path](#failure-path)
  - [Cakupan Saat Ini](#cakupan-saat-ini)
  - [Coverage](#coverage)
  - [Menambah Test Baru](#menambah-test-baru)
  - [Anti-Pattern](#anti-pattern)
- [Bagian 2 — E2E Web](#bagian-2--e2e-web)
  - [Cara Kerja: Otomasi UI Murni](#cara-kerja-otomasi-ui-murni)
  - [Prasyarat Lingkungan](#prasyarat-lingkungan)
  - [Menjalankan E2E](#menjalankan-e2e)
  - [Struktur Suite](#struktur-suite)
  - [Proyek dan Status Login](#proyek-dan-status-login)
  - [Konvensi Penulisan](#konvensi-penulisan)
  - [Isolasi Data](#isolasi-data)
  - [Cakupan Saat Ini](#cakupan-saat-ini-1)
  - [Perbaikan Aplikasi yang Menyertai Suite](#perbaikan-aplikasi-yang-menyertai-suite)
  - [Debugging](#debugging)
- [Batasan](#batasan)

---

# Bagian 1 — Unit Test Server

Unit test server memakai Jest, `ts-jest`, tanpa database, Redis, S3, jaringan, atau Mailpit.

## Ruang Lingkup

Yang diuji:

- Aturan bisnis modul Library: Book, Category, Member, Loan, Report.
- Exception domain, perubahan stok, perhitungan biaya/denda, guard arsip/hapus, dan bentuk data yang disimpan.
- Boundary yang tidak dimiliki aplikasi dimock: repository, `DataSource`, storage.

Yang tidak diuji di sini:

- Controller, guard, pipe, interceptor, dan serialisasi HTTP.
- Query SQL nyata, row lock nyata, dan integritas database.
- Auth, Identity, Access Control, Storage, Notification.
- UI web dan alur end-to-end. Itu ada di [Bagian 2](#bagian-2--e2e-web).

## Menjalankan Test

Dari direktori `server`:

```bash
npm test
```

Perintah yang sering dipakai:

```bash
# seluruh suite, satu worker (dipakai CI)
npm test -- --runInBand

# satu file
npm test -- loan.service

# mode watch
npm run test:watch

# coverage seluruh source
npm run test:cov
```

## Struktur dan Konvensi

File test diletakkan di samping subject-nya:

```text
src/modules/library/resources/
  book/
    book.service.ts
    book.service.spec.ts
  category/
    category.service.ts
    category.service.spec.ts
  member/
    member.service.ts
    member.service.spec.ts
  loan/
    loan.service.ts
    loan.service.spec.ts
  report/
    report.service.ts
    report.service.spec.ts
```

Aturan penulisan:

- Satu `it` menyatakan satu perilaku. Nama menyebut subjek, skenario, dan hasil yang diharapkan.
- Gunakan bahasa yang sama dengan kontrak: `rejects lowering stockTotal below borrowed copies`, bukan `test stock 3`.
- Susun Arrange, Act, Assert secara terlihat dan berurutan.
- Jangan menulis loop, cabang, atau logika di dalam `it`. Variasi data memakai `it.each` atau builder di luar test.
- Jangan bergantung pada urutan test atau state yang dipakai bersama.
- Assert hasil yang terlihat: nilai field, exception, payload yang disimpan, atau state yang tidak berubah.
- Jangan menguji private method. Uji lewat method publik service.

## Anatomi Satu Test

Contoh dari `book.service.spec.ts`:

```ts
it('rejects lowering stockTotal below borrowed copies', async () => {
	const { service, bookRepo } = setup({
		bookRepo: { findOneOrFail: jest.fn().mockResolvedValue(book(10, 7)) },
	});

	await expect(service.update(rq(), { stockTotal: 2 })).rejects.toBeInstanceOf(BookStockBelowBorrowedException);
	expect(bookRepo.save).not.toHaveBeenCalled();
});
```

Yang dibaca dari test ini:

- Stok 10 dengan 7 tersedia berarti 3 copy sedang dipinjam.
- Total baru 2 lebih kecil dari 3, jadi operasi harus ditolak.
- Tidak ada `save`, jadi data tidak berubah.

Helper `setup()` dan `book()` adalah builder. Isi test tetap datar dan mudah dibaca.

## Fixture dan Double

Fixture dinamai sesuai perannya, bukan `data1`, `mockA`, atau `dummy`.

```ts
const book = (stockTotal: number, stockAvailable: number) => ({
	id: 'b1',
	stockTotal,
	stockAvailable,
	cover: null as string | null,
});
```

Double yang dipakai:

| Boundary                 | Bentuk                                                                                                                                                           | Alasan                                            |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Repository               | `find`, `findOne`, `findOneOrFail`, `findOneByOrFail`, `count`, `create`, `merge`, `save`, `softRemove`, `remove`, `recover`, `findAndCount` sebagai `jest.fn()` | Menggantikan database.                            |
| `DataSource.transaction` | Menjalankan callback dengan `manager` berisi `findOne`, `create`, `save`                                                                                         | Menguji aturan di dalam transaksi tanpa database. |
| `StorageService`         | `move`, `delete`, `validateUpload`                                                                                                                               | Menggantikan S3.                                  |
| `file-type`              | `jest.mock('file-type', () => ({ fileTypeFromStream: jest.fn() }))`                                                                                              | Modul ESM tidak bisa diparse Jest tanpa mock.     |

Prinsip mock:

- Mock hanya boundary yang tidak dimiliki aplikasi.
- Jangan memock service atau helper milik sendiri lalu menguji mock tersebut.
- Double harus menolak input yang ditolak pihak asli. Jika repository asli gagal pada data tertentu, test perlu memaksa kegagalan itu.
- Assert bahwa production benar-benar membaca hasil mock. Contoh: stok berubah setelah `save`, bukan hanya `expect(mock).toHaveBeenCalled()`.

Untuk exception, gunakan class asli dari `library.exception.ts`. Jangan membuat exception palsu.

## Determinisme dan Waktu

Test tidak boleh membaca waktu nyata, random, jaringan, atau filesystem.

Untuk aturan tanggal dan denda:

```ts
beforeEach(() => {
	jest.useFakeTimers();
	jest.setSystemTime(new Date('2026-12-03T03:00:00.000Z'));
});

afterEach(() => {
	jest.useRealTimers();
});
```

Aturan:

- Selalu kembalikan timer dengan `jest.useRealTimers()` di `afterEach`.
- Kirim tanggal sebagai ISO UTC eksplisit.
- Perhitungan hari denda memakai kalender `Asia/Jakarta`; test batas tengah malam membuktikan perilaku itu.
- Jangan memakai `sleep`, `setTimeout` nyata, atau pengulangan sampai hijau.
- Test harus lulus di timezone mesin mana pun.

Contoh batas hari dari `loan.service.spec.ts`:

```ts
jest.setSystemTime(new Date('2026-12-02T17:30:00.000Z')); // 00:30 WIB, 3 Des
```

Dengan due date 2 Desember, hasilnya satu hari terlambat.

## Failure Path

Jalur gagal adalah subjek test utama, bukan pelengkap.

Setiap aturan penolakan minimal memeriksa:

1. Exception yang tepat.
2. Efek samping tidak terjadi.
3. State yang relevan tidak berubah.

Contoh:

```ts
await expect(service.borrow({ memberId: 'm1', bookId: 'b1', dueAt: futureDue() }, 'staff-1')).rejects.toBeInstanceOf(
	MemberInactiveException,
);
expect(b.stockAvailable).toBe(2);
expect(manager.save).not.toHaveBeenCalled();
```

Jangan hanya memeriksa `not.toThrow()`. Itu tidak membuktikan apa pun.

## Cakupan Saat Ini

Lima suite, 69 test:

| File                       | Test | Fokus                                              |
| -------------------------- | ---: | -------------------------------------------------- |
| `book.service.spec.ts`     |   18 | Stok, cover, arsip/hapus, buku populer dan terbaru |
| `category.service.spec.ts` |   10 | Guard buku, restore, hitungan kategori populer     |
| `member.service.spec.ts`   |   10 | CRUD, guard pinjaman, validasi field non-null      |
| `loan.service.spec.ts`     |   24 | Pinjam, kembali, biaya, denda, batas hari Jakarta  |
| `report.service.spec.ts`   |    7 | Rentang tanggal, konversi angka, tren, top books   |

Aturan yang dijaga:

- Book: `stockAvailable = stockTotal` saat create; update stok mempertahankan copy yang dipinjam; arsip/hapus diblokir jika ada pinjaman; cover dipindah, diganti, dihapus, atau di-rollback dengan benar.
- Category: arsip/hapus diblokir oleh buku aktif maupun buku yang sudah di-soft-delete.
- Member: hapus permanen diblokir jika punya riwayat pinjaman.
- Loan: due date harus di masa depan; stok dan member aktif diperiksa di dalam transaksi; biaya = harga × hari dengan minimal satu hari; denda = hari terlambat × `finePrice`; `null` dipertahankan saat harga tidak diisi.
- Report: `from > to` ditolak; hasil SQL string dikonversi ke number; tren memakai union tanggal dan urut naik.

## Coverage

Lihat coverage hanya untuk service Library:

```bash
npx jest --runInBand --coverage \
  --collectCoverageFrom='modules/library/**/*.service.ts'
```

Hasil saat dokumen ini ditulis:

| Metrik     |  Nilai |
| ---------- | -----: |
| Statements | 96.35% |
| Branches   | 86.36% |
| Functions  |  82.6% |
| Lines      | 96.66% |

Angka bukan kontrak. Yang penting adalah setiap aturan bisnis punya test yang gagal saat aturan itu rusak.

Konfigurasi `collectCoverageFrom` di `package.json` masih mencakup seluruh `src`. Untuk CI yang menegakkan ambang batas, scope ke service Library agar infrastruktur yang tidak punya unit test tidak menurunkan angka:

```json
"collectCoverageFrom": [
  "modules/library/**/*.service.ts"
]
```

## Menambah Test Baru

Checklist sebelum menulis:

1. Tentukan kontrak yang terlihat dari luar: input, aksi, hasil, error.
2. Cari aturan di service, bukan di private method.
3. Beri nama test sebagai klaim perilaku.
4. Siapkan fixture dengan peran jelas: `borrowedBook`, `inactiveMember`, `overdueLoan`.
5. Mock hanya repository, transaksi, atau storage.
6. Assert hasil dan payload yang disimpan.
7. Tambahkan kasus gagal: exception, efek samping, dan state.
8. Jalankan file tersebut, lalu seluruh suite.

```bash
npm test -- category.service
npm test -- --runInBand
npm run build
```

Jika test baru mengubah kontrak, perbarui [`06-testing-plan.md`](./06-testing-plan.md) pada bagian kasus yang sesuai.

## Anti-Pattern

| Anti-pattern                                  | Mengapa salah                          | Perbaikan                                     |
| --------------------------------------------- | -------------------------------------- | --------------------------------------------- |
| Menghitung ulang rumus produksi di test       | Test ikut berubah saat produksi salah  | Tulis ekspektasi literal dan jelaskan asalnya |
| Menguji private method                        | Refactor aman akan memecahkan test     | Uji lewat method publik                       |
| Memock service sendiri                        | Test hanya membuktikan mock            | Pakai collaborator asli atau mock boundary    |
| Sleep untuk menunggu async                    | Lambat dan flaky                       | `await` hasil atau gunakan fake timer         |
| `expect(mock).toHaveBeenCalled()` tanpa hasil | Memeriksa implementasi, bukan kontrak  | Assert state atau return value                |
| Test dengan urutan dan state bersama          | Hasil bergantung eksekusi              | Bangun state di setiap test                   |
| Mengubah ekspektasi agar sesuai output        | Menutupi bug                           | Turunkan nilai yang benar dari aturan         |
| Snapshot untuk logika bisnis                  | Sulit dibaca dan mudah di-approve buta | Assert field spesifik                         |

---

# Bagian 2 — E2E Web

E2E web memakai Playwright (`web/e2e/*.spec.ts`). Saat dokumen ini ditulis: 46 test journey (plus 2 setup login), semuanya hijau di Chromium.

## Cara Kerja: Otomasi UI Murni

Setiap test mengendarai aplikasi asli di browser asli melawan backend asli. UI adalah satu-satunya pintu masuk.

Aturan:

1. **Tidak ada intercept request.** Tidak pakai `page.route(...)` untuk stub, palsukan, atau tulis-ulang respons API.
2. **Tidak ada panggilan HTTP langsung dari test.** Tidak pakai `page.request` atau `fetch` untuk menata atau memverifikasi data. Satu-satunya pengecualian: probe liveness sekali di global setup (cek reachability, tidak membaca data).
3. **Arrangement juga lewat UI.** Test butuh buku? Officer membuatnya lewat dialog Create book. Butuh pinjaman? Dipinjam lewat dialog Borrow Book.
4. **Assertion mengamati UI yang dirender**: baris tabel, badge, toast, empty state, URL — bukan payload jaringan.
5. **Tidak ada sleep.** Pakai web-first assertion (`toBeVisible`, `toHaveURL`, `toContainText`).
6. **Backend adalah black box di balik satu URL.** Suite hanya mengenal server sebagai `E2E_API_URL` (default `http://localhost:5001`). Tidak ada referensi ke Postgres/Redis/MinIO, perintah seed, env server, atau endpoint internal. Menyalakan, menyeed, dan mematikan backend adalah urusan lingkungan.

Konsekuensi: hanya perilaku yang bisa dicapai dari UI masuk cakupan. Aturan yang tidak bisa diatur dari UI (denda terlambat, respons 500 paksa, duplikasi kode member) tetap di unit server — lihat [Batasan](#batasan).

Helper bersama ada di `web/e2e/support/ui.ts` — kode Playwright biasa yang mengklik dialog yang sama seperti manusia (`createBookViaUi`, `createMemberViaUi`, `borrowViaUi`, `returnViaUi`, `signInViaUi`, dan seterusnya). Semuanya tidak melakukan panggilan jaringan sendiri.

## Prasyarat Lingkungan

Lingkungan menjamin sebelum `npx playwright test`:

- Backend menyajikan API di `E2E_API_URL` (default `http://localhost:5001`) dan menerima request dari origin web (CORS).
- User seeded ada: `member` dan `officer` (staff), password `password`.
- Data fixture ada: kategori dan buku seeded yang dijadwalkan read-only (`Fiction`, `Laskar Pelangi`, dsb.).
- Lingkungan sekali pakai dan direset per run, jadi record unik yang ditinggalkan test tidak pernah menumpuk di tempat yang penting.

Cara lingkungan memenuhi itu (Postgres/Redis/MinIO, perintah seed, `.env` server) bukan urusan suite. Suite hanya memverifikasi bahwa URL API hidup (lihat [Struktur Suite](#struktur-suite)) dan memercayai kontrak di atas.

**Gate liveness.** `web/e2e/global-setup.ts` mem-probe `E2E_API_URL` sekali sebelum semua project berjalan. Respons HTTP apa pun (bahkan 404 — root API tidak punya route) berarti hidup. Jika mati (connection refused/timeout), seluruh run diblokir dengan satu pesan jelas, bukan puluhan test timeout:

```text
Backend API at http://localhost:5001 is not reachable.
Start the E2E environment first, or point E2E_API_URL at a running server.
```

## Menjalankan E2E

Prasyarat: server berjalan di `http://localhost:5001` dengan data seed (`SEED_USERS_PASSWORD=password`).

Dari direktori `web`:

```bash
# seluruh suite (setup login, public, member, officer)
npx playwright test

# satu area saja
npx playwright test public
npx playwright test member-loans
npx playwright test officer-books

# mode interaktif untuk debugging
npx playwright test --ui
npx playwright test --debug
```

Playwright otomatis menyalakan **web saja** (`vite` di 5173, dengan `VITE_API_URL` mengarah ke `E2E_API_URL`) lewat `webServer`, dan menggunakannya ulang jika sudah ada yang berjalan. Backend tidak pernah dikelola suite — jika mati, global setup memblokir run.

Variabel yang bisa diatur:

| Variabel       | Default                    | Fungsi                                 |
| -------------- | -------------------------- | -------------------------------------- |
| `E2E_API_URL`  | `http://localhost:5001`    | URL API backend (satu-satunya pengetahuan suite tentang server). |
| `E2E_WEB_URL`  | `http://localhost:5173`    | URL aplikasi web (baseURL + webServer). |

## Struktur Suite

```text
web/
  playwright.config.ts        # proyek, webServer (web saja), timezone Asia/Jakarta
  e2e/
    global-setup.ts            # gate liveness: probe E2E_API_URL sekali
    auth.setup.ts               # login member & officer lewat form, simpan storageState
    support/
      env.ts                   # E2E_API_URL, kredensial kontrak lingkungan
      ui.ts                    # helper otomasi UI murni
    public.spec.ts              # PUB-01..07
    member-loans.spec.ts       # MEM-01..05
    officer-books.spec.ts       # OB-01..13
    officer-categories.spec.ts  # OC-01..08
    officer-members.spec.ts    # OM-01..06
    officer-loans.spec.ts       # OL-01..07
    officer-reports.spec.ts    # OL-08..09
```

## Proyek dan Status Login

| Proyek    | Storage state          | Isi                                      |
| --------- | ---------------------- | ---------------------------------------- |
| `setup`   | kosong                 | `signInViaUi` untuk `member` dan `officer` (password `password`), simpan `e2e/.auth/<role>.json` |
| `public`  | kosong                 | Journey tanpa login (home, katalog, 404) |
| `member`  | `e2e/.auth/member.json` | My loans                                  |
| `officer` | `e2e/.auth/officer.json` | Books, categories, members, loans, reports |

Login dilakukan **lewat form asli** (`getByLabel('Username or email')`, `getByLabel('Password')`, tombol `Login`), lalu status disimpan per role — bukan login ulang di awal tiap spec. MEM-01 sengaja menguji form login itu sendiri (redirect `?redirect=` harus selamat sampai selesai).

Penting: `browser.newContext()` mewarisi `storageState` dari konfigurasi proyek (diverifikasi di Playwright 1.66: konteks tanpa `storageState` eksplisit tetap ter-login). Test yang butuh konteks benar-benar kosong (MEM-01) harus eksplisit: `browser.newContext({ storageState: { cookies: [], origins: [] } })`. Test yang butuh role lain (arrangement officer di spec member) membuat konteks dengan storage state role itu.

## Konvensi Penulisan

- Selector memakai semantik dulu: `getByRole` dengan accessible name, lalu `getByLabel`/`getByPlaceholder`, lalu `getByText`. `data-*` hanya jika semantik ambigu (mis. kartu katalog `[data-slot="card"]`, input file tersembunyi `input[type="file"]`, sel hari kalender `[data-day]`).
- Nama record unik per test: `e2e-<timestamp>-<rand> <label>` (`uniqueName()`). Assertion hanya pada baris milik test sendiri — tidak pernah pada jumlah global.
- Assertion scoped: jika test peduli satu judul, isi kotak search dulu. Page-1 tidak dijamin berisi judul tertentu karena record run sebelumnya menumpuk di lingkungan dev.
- Toast: `[data-sonner-toast]` difilter teks (`expectToast`). Toast error dari server muncul lewat `MutationCache.onError` di `query.client.ts`.
- Konfirmasi: `getByRole('alertdialog')` dengan judul (mis. `Remove book?`) dan tombol `Yes`.
- Hari kalender: klik `[data-day="M/D/YYYY"]` yang diformat lewat `page.evaluate` agar timezone browser (Asia/Jakarta) yang menentukan, bukan timezone Node.
- Tidak ada `waitForTimeout`. Semua penantian adalah web-first assertion atau `expect.poll`.
- Form react-hook-form `mode: 'onChange'` memvalidasi saat berubah, bukan saat blur: untuk mengeluarkan inline error, isi lalu kosongkan field; untuk menunggu nilai server terikat (dialog edit), assert `toHaveValue` dulu sebelum mengubah.

## Isolasi Data

- Isolasi lewat keunikan nama, bukan skrip cleanup API. Setiap test membuat record-nya sendiri dan hanya meng-assert record itu. Kode member di-generate aplikasi (`MBR-YYYYMMDD-NNNN`).
- Record menetap dalam satu run; itu diterima karena lingkungan sekali pakai. Jangan arahkan E2E ke backend yang datanya dianggap penting.
- Buku seeded read-only: jangan pinjam stok seeded di test; pinjam hanya copy buku buatan test.
- `members.userId` unik di server. Journey yang butuh member tertaut ke user `member` (MEM-02/03) memakai nama tetap `E2E Library Linked Member` dan **mencarinya dulu lewat search**: jika sudah ada dipakai ulang, jika belum dibuat. Cek keberadaan dilakukan setelah hasil search benar-benar selesai (baca teks `N results`), bukan `isVisible()` instan yang balapan dengan debounce.
- Kasus empty-state yang deterministik (MEM-04) memakai user `officer` — tidak punya record member, jadi `/loans` selalu kosong di run mana pun.

## Cakupan Saat Ini

46 test journey, semuanya hijau di Chromium:

| Spec                  | Test | Journey                                                    |
| --------------------- | ---: | ---------------------------------------------------------- |
| `public.spec.ts`      |    7 | Home, katalog, search, filter kategori, paginasi, detail buku, 404 |
| `member-loans.spec.ts`|    4 | Guard login + redirect, isi & isolasi my loans, empty state, tanpa aksi officer |
| `officer-books.spec.ts`|  13 | List, create + validasi, edit, stok naik, stok di bawah pinjaman, arsip/restore/hapus, search/filter/sort/paginasi, cover, detail |
| `officer-categories.spec.ts`| 8 | CRUD, validasi, arsip/restore/hapus dengan guard buku, search + paginasi |
| `officer-members.spec.ts`|  6 | CRUD, badge aktif/inaktif, arsip/restore/hapus dengan guard pinjaman, search + paginasi |
| `officer-loans.spec.ts`|   6 | Borrow + stok turun, validasi pinjam, member inaktif & buku habis tidak ditawarkan, return + stok naik + tak ada return kedua, tab loan |
| `officer-reports.spec.ts`|  2 | Dashboard laporan render, ganti rentang tanggal me-refetch ringkasan |

Dua pengecualian kontrak yang dicatat sebagai ruling (alasan lengkap di [`06-testing-plan.md`](./06-testing-plan.md) §8):

- **OB-06** — dialog stok menjaga batas borrowed dengan atribut `min` native, jadi toast 409 server tidak tercapai dari UI; test meng-assert guard client-side (submit diblok, stok tidak berubah). 409-nya tetap tercakup unit BOOK-07.
- **OL-02** — due date tidak di masa depan ditolak yup dengan inline error `Due date must be after today`, bukan oleh date picker. Test memilih hari ini (selalu dirender grid, bebas kasus batas bulan); ditolak oleh aturan yang sama dengan tanggal masa lalu (paritas LOAN-07 unit).

## Perbaikan Aplikasi yang Menyertai Suite

Suite ini sempat memaksa dua perbaikan semantik di aplikasi (prasyarat rencana §3.2 + satu bug):

- `ResourceActions`: tombol ikon tanpa nama accessible kini punya `aria-label={item.label}`; trigger dropdown `aria-label="More actions"`.
- `SearchInput`: kini punya `aria-label="Search"` (sebelumnya placeholder saja).
- `ResourceListPagination` dan `DataTable`: tombol prev/next kini `aria-label="Previous page"` / `"Next page"`.
- **Bug cover upload**: `BOOK_COVER_MAX_SIZE` dulunya `3 * 1024 * 1024` (byte) padahal kontrak `useUpload` adalah megabyte (`f.size > maxSize * 1024 * 1024`) — batas efektifnya jadi ~3 TB dan file terlalu besar tidak pernah ditolak. Kini `3` (MB), sesuai kontrak hook dan teks toast-nya.

## Debugging

```bash
npx playwright test --headed          # lihat browser
npx playwright test --debug           # inspector + step-by-step
npx playwright test officer-books --grep "OB-06"   # satu test saja
npx playwright show-trace <trace.zip> # trace tersimpan saat gagal (retain-on-failure)
```

Artifact kegagalan (screenshot, video, error-context snapshot) tersimpan di `web/test-results/`. Snapshot `error-context.md` sangat berguna: YAML aksesibilitas dari kondisi page saat gagal.

---

# Batasan

Unit server:

- Repository dan query builder dimock. Unit test tidak membuktikan SQL, relasi, index, atau row lock benar.
- `pessimistic_write` hanya diperiksa sebagai opsi yang dikirim. Perilaku konkurensi nyata memerlukan integration test dengan PostgreSQL.
- Controller, guard, DTO pipe, dan response HTTP tidak tercakup unit. Perilaku HTTP diuji E2E.
- Unit plan untuk modul non-Library (auth, identity, access-control, storage, notification) belum ada.

E2E web:

- Hanya Chromium. Firefox/WebKit belum masuk cakupan.
- Denda terlambat, respons 500 paksa, dan 409 double-return tidak diuji E2E — tidak bisa diatur dari UI murni; tercakup LOAN-13/19/21/22 unit.
- Duplicate member code tidak diuji E2E — dialog Create Member mem-generate kode otomatis.
- E2E tidak memulai, menyeed, atau memeriksa backend. `server/test/app.e2e-spec.ts` masih boilerplate lama dan di luar cakupan.

Jika salah satu batasan mulai menutupi bug nyata, tambahkan suite integrasi terpisah. Jangan memaksa unit test atau E2E UI membuktikan hal yang hanya bisa dibuktikan database atau browser.
