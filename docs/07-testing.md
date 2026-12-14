# Panduan Unit Testing

Cara menulis, menjalankan, dan merawat unit test server Pawstaka.

**Audiens:** developer yang mengubah modul Library atau menambah test baru.

Dokumen ini membahas unit test server. Rencana lengkap kasus uji dan rencana E2E web ada di [`06-testing-plan.md`](./06-testing-plan.md).

## Daftar Isi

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
- [Batasan](#batasan)

## Ruang Lingkup

Yang diuji:

- Aturan bisnis modul Library: Book, Category, Member, Loan, Report.
- Exception domain, perubahan stok, perhitungan biaya/denda, guard arsip/hapus, dan bentuk data yang disimpan.
- Boundary yang tidak dimiliki aplikasi dimock: repository, `DataSource`, storage.

Yang tidak diuji di sini:

- Controller, guard, pipe, interceptor, dan serialisasi HTTP.
- Query SQL nyata, row lock nyata, dan integritas database.
- Auth, Identity, Access Control, Storage, Notification.
- UI web dan alur end-to-end. Itu ada di rencana E2E web.

Test dijalankan dengan Jest dan `ts-jest`, tanpa database, Redis, S3, jaringan, atau Mailpit.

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

## Batasan

- Repository dan query builder dimock. Unit test tidak membuktikan SQL, relasi, index, atau row lock benar.
- `pessimistic_write` hanya diperiksa sebagai opsi yang dikirim. Perilaku konkurensi nyata memerlukan integration test dengan PostgreSQL.
- Controller, guard, DTO pipe, dan response HTTP tidak tercakup. Perilaku itu diuji di E2E atau test HTTP terpisah.
- Test web tidak ada di dokumen ini. Playwright belum terpasang di `web/`.
- `server/test/app.e2e-spec.ts` masih boilerplate lama dan di luar cakupan.

Jika salah satu batasan mulai menutupi bug nyata, tambahkan suite integrasi terpisah. Jangan memaksa unit test membuktikan hal yang hanya bisa dibuktikan database atau browser.

