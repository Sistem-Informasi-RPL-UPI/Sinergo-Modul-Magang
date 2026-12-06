# Laporan & Panduan Automated Testing — Sinergo Modul Magang

Dokumen ini merupakan laporan lengkap implementasi **Automated Testing** untuk proyek **Sinergo Modul Magang (Prodi RPL UPI)** yang mencakup pemetaan **Test Level & Objective**, otomasi **Unit & Integration Test (Vitest)**, **API Test (Postman Collection)**, **System/UI E2E Test (Cypress)**, **CI/CD Pipeline (GitHub Actions)**, tutorial alat, hasil eksekusi, serta analisis kegagalan.

- **Link Repository:** https://github.com/Sistem-Informasi-RPL-UPI/Sinergo-Modul-Magang
- **Total Automated Test Cases:** **82 test case** (70 Vitest Unit & Integration + 6 Postman API + 6 Cypress System/E2E)

---

## 1. Peta Strategi Otomasi (Level, Objective, & Alat)

| Test Level | Sasaran Uji | Objective | Alat Otomasi | Lokasi File |
| :--- | :--- | :--- | :--- | :--- |
| **Unit** | Validasi skema Zod, pemetaan role SSO, rumus bobot & konversi huruf mutu UPI (EP & BVA), generator `.docx` Usulan SK | Functional, Boundary Value Analysis (BVA), Regression | **Vitest** | `features/**/__tests__/*.test.ts`, `utils/__tests__/*.test.ts` |
| **Integration** | Interaksi service bisnis (`logbook.server.ts`, `rubrik.server.ts`) dengan Stub/Mock Prisma, proteksi RBAC, anti-duplikasi | Interface, Security/RBAC, Recovery, Regression | **Vitest + Prisma Mock Stub** | `features/logbooks/__tests__/logbook-service.test.ts`, `features/penilaians/__tests__/rubrik-service.test.ts` |
| **API** | Kontrak JSON endpoint REST `/api/health`, guard autentikasi 401 pada endpoint terproteksi | Interface, Security | **Postman / Postman CLI** | `postman/sinergo-modul-magang.postman_collection.json` |
| **System / E2E** | Tampilan halaman login `/sso/login`, proteksi rute lintas role (`/mahasiswa`, `/dosen/bimbingan`, `/admin/verifikasis`, `/kaprodi/verifikasis`), halaman `/akses-ditolak` | Functional, Security, Regression | **Cypress** | `cypress.config.mjs`, `cypress/e2e/sinergo-magang.cy.js` |
| **CI/CD Gate** | Eksekusi otomatis berurutan: Vitest → Typecheck & Lint → Next.js Production Build | Regression, Quality Gate | **GitHub Actions** | `.github/workflows/ci-testing.yml` |

---

## 2. Daftar Test Case (Ditandai Level & Objective)

### A. Unit & Integration Tests — Vitest (70 Test Cases)

| No | File Test | Jumlah | Level | Objective | Ringkasan Skenario |
| :---: | :--- | :---: | :--- | :--- | :--- |
| 1 | `features/auths/__tests__/map-sso-role.test.ts` | 2 | Unit | Security / Functional | Pemetaan role SSO (case-insensitive & trim spasi) ke enum aplikasi; menolak role tak dikenal (`null`). |
| 2 | `utils/__tests__/grade-converter.test.ts` | 18 | Unit | Functional / BVA / Regression | Rumus skor tertimbang (termasuk uji presisi floating-point `(60, 92, 36)` bobot `30/30/40 = 60`), batas BVA skala huruf UPI (`0, 45.99, 46, 56, 61, 66, 71, 76, 81, 86, 100`), penolakan `-1`, `101`, dan total bobot ≠ `100%`. |
| 3 | `utils/__tests__/sk-docx-builder.test.ts` | 1 | Unit | Functional / Interface | Verifikasi generator `buildSkUsulanDocxBuffer` menghasilkan arsip OOXML `.docx` valid (signature ZIP `PK` `0x50 0x4B`). |
| 4 | `features/penilaians/__tests__/rubrik-service.test.ts` | 3 | Integration | Security / RBAC / Regression | Pengujian `replaceMatakuliahRubrik` dengan Prisma Stub: tolak dosen non-pengampu (`403`), tolak ubah rubrik saat nilai sudah dipublikasikan (`409`), tolak total bobot ≠ 100% (`400`). |
| 5 | `features/logbooks/__tests__/logbook-service.test.ts` | 2 | Integration | Functional / Regression | Pengujian `createMahasiswaLogbook` dengan Prisma Stub: tolak duplikasi `mingguKe` / `bulanKe` pada jenis catatan sama (`409`), tolak tanggal di luar periode magang (`400`). |
| 6 | `features/pendataans/__tests__/pendataan.test.ts` | 4 | Unit & Integration | Functional / BVA | Validasi `pendataanMagangSchema` (valid, tanggal selesai < mulai, pernyataan belum dicentang) + mock query `PendataanMagang`. |
| 7 | `features/lowongans/__tests__/lowongan.test.ts` | 9 | Unit & Integration | Functional / Recovery | Validasi `lowonganMagangSchema` (field wajib, tanggal, null/undefined, tipe data, panjang kolom) + simulasi error koneksi & duplikasi `P2002`. |
| 8 | `features/logbooks/__tests__/logbook.test.ts` | 12 | Unit & Integration | Functional / Recovery | Validasi `logbookSchema` & `validasiLogbookSchema` + simulasi error koneksi & `P2025`. |
| 9 | `features/berkas-akhirs/__tests__/berkas-akhir.test.ts` | 10 | Unit & Integration | Functional / Recovery | Validasi `berkasAkhirSchema` (5 wajib vs opsional, draf, batas URL 255 karakter) + simulasi error relasi `P2003`. |
| 10 | `features/penilaians/__tests__/penilaian.test.ts` | 9 | Unit & Integration | Functional / Recovery | Validasi `penilaianKonversiSchema` (rentang skor 0–100, SKS 1–24, publikasi) + simulasi transaksi gagal & `P2002`. |

### B. API Automated Tests — Postman Collection (6 Test Cases)

File: `postman/sinergo-modul-magang.postman_collection.json`

| ID | Endpoint | Level | Objective | Expected Result |
| :--- | :--- | :--- | :--- | :--- |
| `API-01` | `GET {{baseUrl}}/api/health` | API / Integration | Interface / Availability | Status `200 OK`, `Content-Type: application/json`, `success: true`. |
| `API-02` | `GET {{baseUrl}}/api/profiles/me` (tanpa sesi) | API / Integration | Security | Status `401 Unauthorized`, `success: false`. |
| `API-03` | `GET {{baseUrl}}/api/pendataans` (tanpa sesi) | API / Integration | Security | Status `401 Unauthorized`, `data: null`. |
| `API-04` | `GET {{baseUrl}}/api/logbooks` (tanpa sesi) | API / Integration | Security | Status `401 Unauthorized`, `success: false`. |
| `API-05` | `GET {{baseUrl}}/api/penilaians` (tanpa sesi) | API / Integration | Security | Status `401 Unauthorized`, `success: false`. |
| `API-06` | `GET {{baseUrl}}/api/sks/usulan-docx` (tanpa sesi) | API / Integration | Security | Status `401 Unauthorized`, dokumen SK tidak bocor tanpa autentikasi. |

### C. System / UI E2E Tests — Cypress (6 Test Cases)

File: `cypress/e2e/sinergo-magang.cy.js`

| ID | Skenario | Level | Objective | Expected Result |
| :--- | :--- | :--- | :--- | :--- |
| `E2E-01` | Kunjungi `/sso/login` | System / E2E | Functional | Menampilkan portal login dan tombol autentikasi SSO SACIBIRU. |
| `E2E-02` | Akses `/mahasiswa` tanpa login | System / E2E | Security | Redirect otomatis ke `/sso/login`. |
| `E2E-03` | Akses `/dosen/bimbingan` tanpa login | System / E2E | Security | Redirect otomatis ke `/sso/login`. |
| `E2E-04` | Akses `/admin/verifikasis` tanpa login | System / E2E | Security | Redirect otomatis ke `/sso/login`. |
| `E2E-05` | Akses `/kaprodi/verifikasis` tanpa login | System / E2E | Security | Redirect otomatis ke `/sso/login`. |
| `E2E-06` | Kunjungi `/akses-ditolak` | System / E2E | Functional | Menampilkan pesan penolakan akses & tombol kembali/ganti akun. |

---

## 3. Tutorial Penggunaan Alat Testing

### A. Menjalankan Unit & Integration Test (Vitest)
```bash
npm install
npm test
```
Untuk menjalankan satu file test spesifik:
```bash
npx vitest run utils/__tests__/grade-converter.test.ts
npx vitest run features/logbooks/__tests__/logbook-service.test.ts
```

### B. Menjalankan API Test (Postman / Postman CLI)
1. **Melalui Aplikasi Desktop Postman:**
   - Klik **Import** → pilih file `postman/sinergo-modul-magang.postman_collection.json`.
   - Sesuaikan variabel `baseUrl` (`http://localhost:3000` untuk lokal atau `https://sinergo-modul-magang.vercel.app` untuk production).
   - Klik kanan koleksi → **Run collection** → amati hasil 6 skenario (`API-01` s.d. `API-06`).
2. **Melalui Terminal (Postman CLI):**
   ```bash
   npm install -g postman-cli
   postman collection run postman/sinergo-modul-magang.postman_collection.json
   ```

### C. Menjalankan System / UI E2E Test (Cypress)
1. Jalankan server aplikasi di Terminal 1:
   ```bash
   npm run dev
   ```
2. Jalankan Cypress di Terminal 2 (pastikan `cypress` terpasang via `npx cypress open` atau `npx cypress run`):
   ```bash
   npx cypress open
   # atau mode headless otomatis:
   npx cypress run --browser chrome
   ```

### D. Menjalankan Pipeline CI (GitHub Actions)
- Workflow otomatis berada di `.github/workflows/ci-testing.yml`.
- Berjalan otomatis pada setiap `push` / `pull_request` ke branch `dev` dan `main`, atau manual melalui tab **Actions → CI Automated Testing Pipeline → Run workflow**.
- Menerapkan **Quality Gate** bertahap: `1. Unit & Integration Test (Vitest)` → `2. Typecheck & Lint` → `3. Production Build Gate`. Jika tahap 1 gagal, tahap 2 dan 3 otomatis dilewati.

---

## 4. Analisis Kegagalan (Failure Analysis) yang Ditemukan & Diperbaiki

Selama proses audit dan eksekusi automated testing, ditemukan beberapa kegagalan nyata beserta perbaikannya:

| No | Kasus Kegagalan | Akar Masalah (Root Cause) | Perbaikan yang Dilakukan | Status |
| :---: | :--- | :--- | :--- | :---: |
| 1 | `tsc --noEmit` gagal pada `features/pendataans/components/pendataan-stepper.tsx` baris 95–96 | Properti animasi `pathLength` dipakai pada `<motion.polyline>`, padahal Framer Motion hanya mengetik `pathLength` pada `<motion.path>`. | Mengubah `<motion.polyline points="20 6 9 17 4 12" />` menjadi `<motion.path d="M20 6L9 17l-5-5" />`. | **Fixed** |
| 2 | `tests/mocks/prisma-mock.ts` error tipe `unknown` & kurang model baru | Model `storedFile` dan method `deleteMany` / `updateMany` / `createMany` belum didaftarkan di mock Prisma. | Menambahkan `storedFile` dan method batch ke `PrismaDelegateMock` serta typing eksplisit di `resetPrismaMock()`. | **Fixed** |
| 3 | `logbook-service.test.ts` gagal (`Expected status 409, Received 400`) | Stub test awal me-mock `prismaMock.pendataanMagang.findFirst`, padahal kode produksi `createMahasiswaLogbook` memanggil `prisma.pendataanMagang.findUnique`. | Menyesuaikan stub ke `prismaMock.pendataanMagang.findUnique` sehingga alur validasi duplikasi `409` teruji akurat. | **Fixed** |
| 4 | Kesenjangan cakupan (*shadow schema gap*) | 6 file test awal hanya menguji skema duplikat dan mock Prisma langsung tanpa memanggil aturan bisnis produksi. | Menambahkan 4 suite baru (`grade-converter.test.ts`, `sk-docx-builder.test.ts`, `rubrik-service.test.ts`, `logbook-service.test.ts`) yang langsung menguji fungsi & service produksi. | **Fixed** |

---

## 5. Hasil Verifikasi Akhir
- **Vitest (`npm test`):** `10 passed (10)` test files · **`70 passed (70)`** tests.
- **TypeScript (`npm run typecheck`):** Lulus (`0` error).
- **ESLint (`npm run lint`):** Lulus (`0` error).
- **Production Build (`npm run build`):** Lulus (`0` error).
