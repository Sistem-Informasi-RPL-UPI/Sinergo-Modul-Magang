# Panduan Automated Testing (Vitest)

Dokumen ini menjelaskan cara menjalankan *automated unit testing* untuk domain modul **Sinergo Modul Magang** beserta daftar lengkap **46 test case** yang tersedia.

## Arsitektur & Konfigurasi Pengujian

- **Test Runner**: Vitest (`vitest.config.ts`), menggunakan environment `node` dan alias path `@/*` yang mengarah ke root proyek.
- **Setup Otomatis**: `tests/setup.ts` melakukan mocking global terhadap `@/libs/prisma` menggunakan `prismaMock` serta memanggil `resetPrismaMock()` dan `vi.clearAllMocks()` di setiap `beforeEach` agar tidak ada state yang bocor antar test case.
- **Prisma Mock**: `tests/mocks/prisma-mock.ts` menyediakan fungsi mock (`findUnique`, `findFirst`, `findMany`, `create`, `update`, `upsert`, `delete`, `count`, serta `$transaction`, `$connect`, `$disconnect`) untuk seluruh model Prisma sehingga test berjalan cepat tanpa koneksi ke MySQL Aiven.

## Cara Menjalankan Test

Jalankan seluruh test suite dari root proyek:

```bash
npm run test
```

Untuk menjalankan test pada satu fitur atau satu file tertentu:

```bash
npx vitest run features/lowongans/__tests__/lowongan.test.ts
npx vitest run features/logbooks/__tests__/logbook.test.ts
npx vitest run features/berkas-akhirs/__tests__/berkas-akhir.test.ts
npx vitest run features/penilaians/__tests__/penilaian.test.ts
```

Untuk memverifikasi keamanan tipe dan linting bersamaan dengan test:

```bash
npm run test && npm run typecheck && npm run lint
```

---

## Daftar 46 Test Case Otomatis

### 1. `features/auths/__tests__/map-sso-role.test.ts` (2 test)

| No | Suite (`describe`) | Nama Test Case (`it`) |
|---|---|---|
| 1 | `mapSsoRoleToAppRole` | memetakan role SSO dengan variasi huruf besar/kecil dan spasi ke enum aplikasi |
| 2 | `mapSsoRoleToAppRole` | mengembalikan null untuk role SSO yang tidak dikenali |

### 2. `features/pendataans/__tests__/pendataan.test.ts` (4 test)

| No | Suite (`describe`) | Nama Test Case (`it`) |
|---|---|---|
| 3 | `pendataanMagangSchema` | menerima payload pendataan magang yang valid |
| 4 | `pendataanMagangSchema` | menolak payload jika tanggal selesai lebih awal dari tanggal mulai |
| 5 | `pendataanMagangSchema` | menolak payload jika pernyataan kebenaran belum dicentang |
| 6 | `Prisma Mock untuk PendataanMagang` | memungkinkan query pendataan dijalankan tanpa koneksi database asli |

### 3. `features/lowongans/__tests__/lowongan.test.ts` (9 test)

| No | Suite (`describe`) | Nama Test Case (`it`) |
|---|---|---|
| 7 | `lowonganMagangSchema` | menerima payload lowongan magang yang valid |
| 8 | `lowonganMagangSchema` | menolak payload jika input wajib kosong |
| 9 | `lowonganMagangSchema` | menolak payload jika format batas tanggal tidak valid |
| 10 | `lowonganMagangSchema` | menolak input null, undefined, dan payload kosong pada field wajib |
| 11 | `lowonganMagangSchema` | menolak tipe data yang salah dan enum yang tidak valid |
| 12 | `lowonganMagangSchema` | menolak string yang melebihi batas panjang kolom database |
| 13 | `Prisma Mock untuk LowonganMagang` | memverifikasi prisma.lowonganMagang.create dan findMany dipanggil dengan parameter yang tepat |
| 14 | `Prisma Mock untuk LowonganMagang` | menangani error koneksi database saat mengambil daftar lowongan |
| 15 | `Prisma Mock untuk LowonganMagang` | menangani error duplikasi data (P2002) saat melamar lowongan |

### 4. `features/logbooks/__tests__/logbook.test.ts` (12 test)

| No | Suite (`describe`) | Nama Test Case (`it`) |
|---|---|---|
| 16 | `logbookSchema` | menerima payload logbook kegiatan yang valid |
| 17 | `logbookSchema` | menolak payload jika deskripsi kegiatan atau bukti foto kosong |
| 18 | `logbookSchema` | menolak payload jika format tanggal tidak valid atau mingguKe kurang dari 1 |
| 19 | `logbookSchema` | menolak input null atau undefined pada payload maupun field wajib |
| 20 | `logbookSchema` | menolak tipe data salah, bilangan desimal, dan mingguKe melebihi batas |
| 21 | `logbookSchema` | menolak URL atau nama file bukti yang terlalu panjang |
| 22 | `validasiLogbookSchema` | menolak status PERLU_REVISI jika catatan pembimbing kosong |
| 23 | `validasiLogbookSchema` | menerima status TERVALIDASI tanpa catatan pembimbing |
| 24 | `validasiLogbookSchema` | menolak status validasi null atau tipe catatanPembimbing yang salah |
| 25 | `Prisma Mock untuk Logbook` | memverifikasi prisma.logbook.create dan update dipanggil dengan parameter yang tepat |
| 26 | `Prisma Mock untuk Logbook` | menangani error koneksi database saat menyimpan logbook baru |
| 27 | `Prisma Mock untuk Logbook` | menangani error data tidak ditemukan (P2025) saat validasi logbook |

### 5. `features/berkas-akhirs/__tests__/berkas-akhir.test.ts` (10 test)

| No | Suite (`describe`) | Nama Test Case (`it`) |
|---|---|---|
| 28 | `berkasAkhirSchema` | menerima payload LENGKAP_DIKIRIM jika 5 dokumen wajib terisi tanpa sertifikat opsional |
| 29 | `berkasAkhirSchema` | menerima payload DRAF meskipun dokumen wajib belum lengkap |
| 30 | `berkasAkhirSchema` | menolak payload LENGKAP_DIKIRIM jika salah satu dokumen wajib kosong |
| 31 | `berkasAkhirSchema` | menolak payload jika nilaiInstansi di luar rentang 0-100 atau pendataanId tidak valid |
| 32 | `berkasAkhirSchema` | menolak input null atau undefined pada payload maupun pendataanId |
| 33 | `berkasAkhirSchema` | menolak tipe data salah dan nilaiInstansi negatif |
| 34 | `berkasAkhirSchema` | menolak URL berkas yang melebihi batas 255 karakter |
| 35 | `Prisma Mock untuk BerkasAkhir` | memverifikasi prisma.berkasAkhir.upsert dan findUnique dipanggil dengan parameter yang tepat |
| 36 | `Prisma Mock untuk BerkasAkhir` | menangani error koneksi database saat membaca berkas akhir |
| 37 | `Prisma Mock untuk BerkasAkhir` | menangani error constraint relasi (P2003) saat menyimpan berkas akhir |

### 6. `features/penilaians/__tests__/penilaian.test.ts` (9 test)

| No | Suite (`describe`) | Nama Test Case (`it`) |
|---|---|---|
| 38 | `penilaianKonversiSchema` | menerima payload penilaian konversi yang valid dan lengkap untuk publikasi |
| 39 | `penilaianKonversiSchema` | menolak payload jika skor rubrik di luar rentang 0-100 atau SKS tidak valid |
| 40 | `penilaianKonversiSchema` | menolak publikasi jika nilai akhir, nilai huruf, atau rubrik belum diisi |
| 41 | `penilaianKonversiSchema` | menolak input null atau undefined pada payload maupun field wajib |
| 42 | `penilaianKonversiSchema` | menolak tipe data salah, bilangan desimal pada SKS, dan enum tidak valid |
| 43 | `penilaianKonversiSchema` | menolak nilaiHuruf yang melebihi 3 karakter dan sksKonversi di atas 24 |
| 44 | `Prisma Mock untuk KonversiMataKuliah` | memverifikasi prisma.konversiMataKuliah.upsert dan nilaiRubrikMahasiswa.create dipanggil dengan parameter yang tepat |
| 45 | `Prisma Mock untuk KonversiMataKuliah` | menangani error koneksi database saat transaksi penilaian konversi gagal |
| 46 | `Prisma Mock untuk KonversiMataKuliah` | menangani error duplikasi skor komponen rubrik (P2002) |
