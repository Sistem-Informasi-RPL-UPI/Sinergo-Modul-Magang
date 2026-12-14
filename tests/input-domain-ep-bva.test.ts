import { describe, expect, it } from "vitest";
import { berkasAkhirSchema } from "@/features/berkas-akhirs/schemas/berkas-akhir.schema";
import {
  logbookSchema,
  validasiLogbookSchema,
} from "@/features/logbooks/schemas/logbook.schema";
import { lowonganMagangSchema } from "@/features/lowongans/schemas/lowongan.schema";
import { pendataanMagangSchema } from "@/features/pendataans/schemas/pendataan.schema";
import { penilaianKonversiSchema } from "@/features/penilaians/schemas/penilaian.schema";
import { mapSsoRoleToAppRole } from "@/libs/auth";
import { saveUploadedFile } from "@/libs/storage";
import {
  calculateWeightedRubricScore,
  convertScoreToLetterGrade,
  evaluateRubricConversion,
} from "@/utils/grade-converter";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

function makeValidPenilaian(overrides: Record<string, unknown> = {}) {
  return {
    pendataanId: VALID_UUID,
    matakuliahId: VALID_UUID,
    sksKonversi: 3,
    tingkatKesesuaian: "SESUAI",
    nilaiInstansiRef: 85,
    nilaiDosen: 88,
    nilaiAkhir: 88,
    nilaiHuruf: "A-",
    statusPenilaian: "DIPUBLIKASIKAN",
    nilaiRubriks: [{ komponenRubrikId: VALID_UUID, skor: 88 }],
    ...overrides,
  };
}

function makeValidLogbook(overrides: Record<string, unknown> = {}) {
  return {
    pendataanId: VALID_UUID,
    jenisCatatan: "MINGGUAN",
    tanggal: "2026-08-15",
    mingguKe: 1,
    deskripsiKegiatan: "Implementasi modul autentikasi SSO dan pengujian API.",
    fotoBuktiUrl: "https://storage.example.com/logbook/bukti-1.jpg",
    namaFileBukti: "bukti-1.jpg",
    ...overrides,
  };
}

function makeValidBerkas(overrides: Record<string, unknown> = {}) {
  return {
    pendataanId: VALID_UUID,
    loaUrl: "https://storage.example.com/berkas/loa.pdf",
    rubrikKonversiUrl: "https://storage.example.com/berkas/logbook.pdf",
    laporanAkhirUrl: "https://storage.example.com/berkas/laporan.pdf",
    drafPksUrl: "https://storage.example.com/berkas/pks.pdf",
    transkripInstansiUrl: "https://storage.example.com/berkas/transkrip.pdf",
    presentasiUrl: "https://drive.google.com/file/d/presentasi",
    sertifikatUrl: null,
    statusBerkas: "LENGKAP_DIKIRIM",
    ...overrides,
  };
}

describe("Input Domain Testing (EP & BVA) Modul Magang", () => {
  it("ID-01: BVA skor rubrik batas bawah (0, 0, 0) bobot (40%, 35%, 25%)", () => {
    const res = evaluateRubricConversion([
      { skor: 0, bobotPersen: 40 },
      { skor: 0, bobotPersen: 35 },
      { skor: 0, bobotPersen: 25 },
    ]);
    expect(res.nilaiAkhir).toBe(0);
    expect(res.nilaiHuruf).toBe("E");
    expect(res.bobotMutu).toBe(0);
  });

  it("ID-02: BVA skor rubrik di luar batas bawah (-1, 80) bobot (50%, 50%)", () => {
    expect(() =>
      calculateWeightedRubricScore([
        { skor: -1, bobotPersen: 50 },
        { skor: 80, bobotPersen: 50 },
      ]),
    ).toThrow("rentang 0 hingga 100");
  });

  it("ID-03: BVA skor rubrik batas atas (100, 100, 100) bobot (40%, 35%, 25%)", () => {
    const res = evaluateRubricConversion([
      { skor: 100, bobotPersen: 40 },
      { skor: 100, bobotPersen: 35 },
      { skor: 100, bobotPersen: 25 },
    ]);
    expect(res.nilaiAkhir).toBe(100);
    expect(res.nilaiHuruf).toBe("A");
    expect(res.bobotMutu).toBe(4);
  });

  it("ID-04: BVA skor rubrik di luar batas atas (101, 80) bobot (50%, 50%)", () => {
    expect(() =>
      calculateWeightedRubricScore([
        { skor: 101, bobotPersen: 50 },
        { skor: 80, bobotPersen: 50 },
      ]),
    ).toThrow("rentang 0 hingga 100");
  });

  it("ID-05: EP skor rubrik valid (90, 85, 88) bobot (40%, 35%, 25%)", () => {
    const res = evaluateRubricConversion([
      { skor: 90, bobotPersen: 40 },
      { skor: 85, bobotPersen: 35 },
      { skor: 88, bobotPersen: 25 },
    ]);
    expect(res.nilaiAkhir).toBe(87.75);
    expect(res.nilaiHuruf).toBe("A-");
    expect(res.bobotMutu).toBe(3.7);
  });

  it("ID-06: BVA total bobot rubrik di bawah 100% (40% + 40% = 80%)", () => {
    expect(() =>
      calculateWeightedRubricScore([
        { skor: 80, bobotPersen: 40 },
        { skor: 80, bobotPersen: 40 },
      ]),
    ).toThrow("harus tepat 100%");
  });

  it("ID-07: BVA total bobot rubrik di atas 100% (60% + 50% = 110%)", () => {
    expect(() =>
      calculateWeightedRubricScore([
        { skor: 80, bobotPersen: 60 },
        { skor: 80, bobotPersen: 50 },
      ]),
    ).toThrow("harus tepat 100%");
  });

  it("ID-08: BVA daftar komponen rubrik kosong (0 komponen)", () => {
    expect(() => calculateWeightedRubricScore([])).toThrow(
      "tidak boleh kosong",
    );
  });

  it("ID-09: BVA skala UPI batas bawah E (skor = 0)", () => {
    expect(convertScoreToLetterGrade(0)).toEqual({
      nilaiHuruf: "E",
      bobotMutu: 0,
    });
  });

  it("ID-10: BVA skala UPI batas atas E (skor = 54.99)", () => {
    expect(convertScoreToLetterGrade(54.99)).toEqual({
      nilaiHuruf: "E",
      bobotMutu: 0,
    });
  });

  it("ID-11: BVA skala UPI batas bawah D (skor = 55)", () => {
    expect(convertScoreToLetterGrade(55)).toEqual({
      nilaiHuruf: "D",
      bobotMutu: 1,
    });
  });

  it("ID-12: BVA skala UPI batas atas D (skor = 59.99)", () => {
    expect(convertScoreToLetterGrade(59.99)).toEqual({
      nilaiHuruf: "D",
      bobotMutu: 1,
    });
  });

  it("ID-13: BVA skala UPI batas bawah lulus C (skor = 60)", () => {
    expect(convertScoreToLetterGrade(60)).toEqual({
      nilaiHuruf: "C",
      bobotMutu: 2,
    });
  });

  it("ID-14: BVA skala UPI batas bawah C+ (skor = 66)", () => {
    expect(convertScoreToLetterGrade(66)).toEqual({
      nilaiHuruf: "C+",
      bobotMutu: 2.3,
    });
  });

  it("ID-15: BVA skala UPI batas bawah B- (skor = 71)", () => {
    expect(convertScoreToLetterGrade(71)).toEqual({
      nilaiHuruf: "B-",
      bobotMutu: 2.7,
    });
  });

  it("ID-16: BVA skala UPI batas bawah B (skor = 76)", () => {
    expect(convertScoreToLetterGrade(76)).toEqual({
      nilaiHuruf: "B",
      bobotMutu: 3,
    });
  });

  it("ID-17: BVA skala UPI batas bawah B+ (skor = 81)", () => {
    expect(convertScoreToLetterGrade(81)).toEqual({
      nilaiHuruf: "B+",
      bobotMutu: 3.3,
    });
  });

  it("ID-18: BVA skala UPI batas bawah A- (skor = 86)", () => {
    expect(convertScoreToLetterGrade(86)).toEqual({
      nilaiHuruf: "A-",
      bobotMutu: 3.7,
    });
  });

  it("ID-19: BVA skala UPI batas bawah A (skor = 92) & luar rentang (-0.01, 100.01)", () => {
    expect(convertScoreToLetterGrade(92)).toEqual({
      nilaiHuruf: "A",
      bobotMutu: 4,
    });
    expect(() => convertScoreToLetterGrade(-0.01)).toThrow();
    expect(() => convertScoreToLetterGrade(100.01)).toThrow();
  });

  it("ID-20: BVA sksKonversi di luar batas bawah (sksKonversi = 0)", () => {
    const res = penilaianKonversiSchema.safeParse(
      makeValidPenilaian({ sksKonversi: 0 }),
    );
    expect(res.success).toBe(false);
  });

  it("ID-21: BVA sksKonversi tepat batas bawah (1) dan batas atas (24)", () => {
    expect(
      penilaianKonversiSchema.safeParse(makeValidPenilaian({ sksKonversi: 1 }))
        .success,
    ).toBe(true);
    expect(
      penilaianKonversiSchema.safeParse(makeValidPenilaian({ sksKonversi: 24 }))
        .success,
    ).toBe(true);
  });

  it("ID-22: BVA sksKonversi di luar batas atas (sksKonversi = 25)", () => {
    const res = penilaianKonversiSchema.safeParse(
      makeValidPenilaian({ sksKonversi: 25 }),
    );
    expect(res.success).toBe(false);
  });

  it("ID-23: EP sksKonversi partisi invalid non-bulat (sksKonversi = 3.5)", () => {
    const res = penilaianKonversiSchema.safeParse(
      makeValidPenilaian({ sksKonversi: 3.5 }),
    );
    expect(res.success).toBe(false);
  });

  it("ID-24: BVA panjang nilaiHuruf di atas batas 3 char ('ABCD')", () => {
    const res = penilaianKonversiSchema.safeParse(
      makeValidPenilaian({ nilaiHuruf: "ABCD" }),
    );
    expect(res.success).toBe(false);
  });

  it("ID-25: BVA mingguKe Logbook di luar batas bawah (mingguKe = 0)", () => {
    const res = logbookSchema.safeParse(makeValidLogbook({ mingguKe: 0 }));
    expect(res.success).toBe(false);
  });

  it("ID-26: BVA mingguKe Logbook tepat batas bawah (1) dan batas atas (52)", () => {
    expect(
      logbookSchema.safeParse(makeValidLogbook({ mingguKe: 1 })).success,
    ).toBe(true);
    expect(
      logbookSchema.safeParse(makeValidLogbook({ mingguKe: 52 })).success,
    ).toBe(true);
  });

  it("ID-27: BVA mingguKe Logbook di luar batas atas (mingguKe = 53)", () => {
    const res = logbookSchema.safeParse(makeValidLogbook({ mingguKe: 53 }));
    expect(res.success).toBe(false);
  });

  it("ID-28: EP mingguKe Logbook partisi invalid desimal (mingguKe = 2.5)", () => {
    const res = logbookSchema.safeParse(makeValidLogbook({ mingguKe: 2.5 }));
    expect(res.success).toBe(false);
  });

  it("ID-29: EP validasi Logbook PERLU_REVISI dengan catatan kosong ('')", () => {
    const res = validasiLogbookSchema.safeParse({
      statusValidasi: "PERLU_REVISI",
      catatanPembimbing: "",
    });
    expect(res.success).toBe(false);
  });

  it("ID-30: EP validasi Logbook TERVALIDASI dengan catatan null", () => {
    const res = validasiLogbookSchema.safeParse({
      statusValidasi: "TERVALIDASI",
      catatanPembimbing: null,
    });
    expect(res.success).toBe(true);
  });

  it("ID-31: BVA Berkas Akhir LENGKAP_DIKIRIM kurang 1 slot wajib (5/6)", () => {
    const res = berkasAkhirSchema.safeParse(
      makeValidBerkas({ laporanAkhirUrl: "" }),
    );
    expect(res.success).toBe(false);
  });

  it("ID-32: BVA Berkas Akhir LENGKAP_DIKIRIM tepat 6 slot wajib (sertifikat = null)", () => {
    const res = berkasAkhirSchema.safeParse(makeValidBerkas());
    expect(res.success).toBe(true);
  });

  it("ID-33: BVA panjang URL Berkas Akhir melebihi 255 karakter (256 char)", () => {
    const overUrl = `https://storage.example.com/${"a".repeat(224)}.pdf`;
    expect(overUrl.length).toBe(256);
    const res = berkasAkhirSchema.safeParse(makeValidBerkas({ loaUrl: overUrl }));
    expect(res.success).toBe(false);
  });

  it("ID-34: BVA Pendataan rentang tanggal terbalik (2026-12-01 > 2026-08-01)", () => {
    const res = pendataanMagangSchema.safeParse({
      semesterId: VALID_UUID,
      dosenPembimbingId: VALID_UUID,
      namaInstansi: "PT Teknologi Nusantara",
      alamatInstansi: "Jl. Pendidikan No. 15, Bandung",
      kontakInstansi: "hrd@teknologi.id",
      posisi: "Software Engineer Intern",
      jenisProgram: "MSIB",
      modeKegiatan: "HYBRID",
      tanggalMulai: "2026-12-01",
      tanggalSelesai: "2026-08-01",
      fileLoaAwalUrl: "https://storage.example.com/loa.pdf",
      fileLoaAwalNama: "loa.pdf",
      pernyataanBenar: true,
    });
    expect(res.success).toBe(false);
  });

  it("ID-35: BVA Lowongan panjang kolom melebihi batas (judul 151 char, posisi 101 char)", () => {
    const res = lowonganMagangSchema.safeParse({
      judulLowongan: "A".repeat(151),
      namaInstansi: "PT Inovasi Digital",
      posisiBidang: "B".repeat(101),
      lokasiModeKerja: "Bandung · Hybrid",
      sumberLowongan: "MITRA_KAMPUS",
      kontakInstansi: "hr@inovasi.id",
      deskripsi: "Deskripsi lowongan magang valid.",
      persyaratan: "Persyaratan lowongan magang valid.",
      statusLowongan: "AKTIF",
    });
    expect(res.success).toBe(false);
  });

  it("ID-36: EP pemetaan Role SSO valid (' Mahasiswa ', 'DOSEN', 'admin', 'Kaprodi') vs invalid ('SuperAdmin', '')", () => {
    expect(mapSsoRoleToAppRole(" Mahasiswa ")).toBe("MAHASISWA");
    expect(mapSsoRoleToAppRole("DOSEN")).toBe("DOSEN");
    expect(mapSsoRoleToAppRole("admin")).toBe("ADMIN");
    expect(mapSsoRoleToAppRole("Kaprodi")).toBe("KAPRODI");
    expect(mapSsoRoleToAppRole("SuperAdmin")).toBeNull();
    expect(mapSsoRoleToAppRole("")).toBeNull();
  });

  it("ID-37: BVA upload PDF berkas-akhir ukuran 0 byte (kosong)", async () => {
    const emptyFile = new File([], "kosong.pdf", { type: "application/pdf" });
    await expect(
      saveUploadedFile({
        file: emptyFile,
        category: "berkas-akhir",
        role: "MAHASISWA",
      }),
    ).rejects.toThrow("kosong");
  });

  it("ID-38: BVA upload PDF berkas-akhir melebihi batas 4 MB (4 MB + 1 byte)", async () => {
    const over4Mb = new Uint8Array(4 * 1024 * 1024 + 1);
    over4Mb.set([0x25, 0x50, 0x44, 0x46, 0x2d], 0);
    const bigPdf = new File([over4Mb], "laporan-besar.pdf", {
      type: "application/pdf",
    });
    await expect(
      saveUploadedFile({
        file: bigPdf,
        category: "berkas-akhir",
        role: "MAHASISWA",
      }),
    ).rejects.toThrow("4 MB");
  });

  it("ID-39: BVA upload logo-instansi melebihi batas 2 MB (2 MB + 1 byte)", async () => {
    const over2Mb = new Uint8Array(2 * 1024 * 1024 + 1);
    over2Mb.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    const bigLogo = new File([over2Mb], "logo-besar.png", {
      type: "image/png",
    });
    await expect(
      saveUploadedFile({
        file: bigLogo,
        category: "logo-instansi",
        role: "ADMIN",
      }),
    ).rejects.toThrow("2 MB");
  });

  it("ID-40: EP upload file palsu (teks biasa menyamar .pdf / magic bytes invalid)", async () => {
    const fakePdf = new File(["ini bukan PDF asli"], "palsu.pdf", {
      type: "application/pdf",
    });
    await expect(
      saveUploadedFile({
        file: fakePdf,
        category: "berkas-akhir",
        role: "MAHASISWA",
      }),
    ).rejects.toThrow("tidak sah");
  });
});
