import { describe, expect, it } from "vitest";
import {
  berkasAkhirSchema,
  updateBerkasAkhirDraftSchema,
} from "@/features/berkas-akhirs/schemas/berkas-akhir.schema";
import { prisma } from "@/libs/prisma";
import { prismaMock } from "@/tests/mocks/prisma-mock";
import {
  buildLogbookPdfBuffer,
  buildLogbookPdfFileName,
} from "@/utils/logbook-pdf-builder";
import { buildBerkasSubjectFileName } from "@/utils/berkas-subject-name";
import {
  DEFAULT_PANDUAN_BERKAS,
  updatePanduanBerkasSchema,
} from "@/features/berkas-akhirs/schemas/panduan-berkas.schema";

const validLengkapPayload = {
  pendataanId: "11111111-1111-4111-8111-111111111111",
  loaUrl: "https://storage.example.com/berkas/LoA_Budi.pdf",
  rubrikKonversiUrl: "https://storage.example.com/berkas/Logbook_Budi.pdf",
  laporanAkhirUrl: "https://storage.example.com/berkas/Laporan_MBKM_Budi.pdf",
  drafPksUrl: "https://storage.example.com/berkas/PKS_Mitra.docx",
  transkripInstansiUrl:
    "https://storage.example.com/berkas/Transkrip_Nilai_Budi.pdf",
  presentasiUrl: "https://storage.example.com/berkas/presentasi_Budi.mp4",
  sertifikatUrl: null,
  nilaiInstansi: 92.5,
  statusBerkas: "LENGKAP_DIKIRIM" as const,
};

describe("berkasAkhirSchema", () => {
  it("menerima payload LENGKAP_DIKIRIM jika 6 dokumen wajib terisi tanpa sertifikat opsional", () => {
    const result = berkasAkhirSchema.safeParse(validLengkapPayload);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.nilaiInstansi).toBe(92.5);
      expect(result.data.sertifikatUrl).toBeNull();
    }
  });

  it("menerima payload DRAF meskipun dokumen wajib belum lengkap", () => {
    const result = berkasAkhirSchema.safeParse({
      pendataanId: "11111111-1111-4111-8111-111111111111",
      loaUrl: "https://storage.example.com/berkas/loa-akhir.pdf",
      statusBerkas: "DRAF",
    });

    expect(result.success).toBe(true);
  });

  it("menolak payload LENGKAP_DIKIRIM jika salah satu dokumen wajib kosong", () => {
    const result = berkasAkhirSchema.safeParse({
      ...validLengkapPayload,
      laporanAkhirUrl: "",
      transkripInstansiUrl: null,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.laporanAkhirUrl).toBeDefined();
      expect(errors.transkripInstansiUrl).toBeDefined();
    }
  });

  it("menolak payload jika nilaiInstansi di luar rentang 0-100 atau pendataanId tidak valid", () => {
    const result = berkasAkhirSchema.safeParse({
      ...validLengkapPayload,
      pendataanId: "bukan-uuid",
      nilaiInstansi: 105,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.pendataanId).toBeDefined();
      expect(errors.nilaiInstansi).toBeDefined();
    }
  });

  it("menolak input null atau undefined pada payload maupun pendataanId", () => {
    expect(berkasAkhirSchema.safeParse(null).success).toBe(false);
    expect(berkasAkhirSchema.safeParse(undefined).success).toBe(false);

    const nullPendataanResult = berkasAkhirSchema.safeParse({
      ...validLengkapPayload,
      pendataanId: null,
    });
    expect(nullPendataanResult.success).toBe(false);

    const undefPendataanResult = berkasAkhirSchema.safeParse({
      ...validLengkapPayload,
      pendataanId: undefined,
    });
    expect(undefPendataanResult.success).toBe(false);
  });

  it("menolak tipe data salah dan nilaiInstansi negatif", () => {
    const result = berkasAkhirSchema.safeParse({
      ...validLengkapPayload,
      loaUrl: 98765,
      nilaiInstansi: "sembilan-puluh",
      statusBerkas: "SELESAI",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.loaUrl).toBeDefined();
      expect(errors.nilaiInstansi).toBeDefined();
      expect(errors.statusBerkas).toBeDefined();
    }

    const negativeScoreResult = berkasAkhirSchema.safeParse({
      ...validLengkapPayload,
      nilaiInstansi: -1,
    });
    expect(negativeScoreResult.success).toBe(false);
  });

  it("menolak URL berkas yang melebihi batas 255 karakter", () => {
    const longUrl = `https://storage.example.com/berkas/${"z".repeat(230)}.pdf`;
    const result = berkasAkhirSchema.safeParse({
      ...validLengkapPayload,
      drafPksUrl: longUrl,
      sertifikatUrl: longUrl,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.drafPksUrl).toBeDefined();
      expect(errors.sertifikatUrl).toBeDefined();
    }
  });

  it("menerima DOCX/PDF untuk Draft PKS dan tautan URL untuk Rekaman Presentasi pada updateBerkasAkhirDraftSchema", () => {
    const validDraft = updateBerkasAkhirDraftSchema.safeParse({
      drafPksUrl:
        "/api/uploads/berkas-akhir/11111111-1111-4111-8111-111111111111.docx",
      presentasiUrl: "https://drive.google.com/file/d/12345/view",
    });
    expect(validDraft.success).toBe(true);

    const invalidPresentasi = updateBerkasAkhirDraftSchema.safeParse({
      presentasiUrl: "bukan-tautan-valid",
    });
    expect(invalidPresentasi.success).toBe(false);

    const invalidProtocol = updateBerkasAkhirDraftSchema.safeParse({
      presentasiUrl: "ftp://example.com/presentasi.mp4",
    });
    expect(invalidProtocol.success).toBe(false);
  });

  it("menghasilkan buffer PDF valid dan subject file sesuai format untuk Logbook Export", () => {
    expect(buildLogbookPdfFileName("Budi Santoso")).toBe(
      "Logbook_Budi Santoso.pdf",
    );
    const buf = buildLogbookPdfBuffer({
      mahasiswa: {
        nama: "Budi Santoso",
        nim: "2201234",
        prodi: "Rekayasa Perangkat Lunak",
        angkatan: 2022,
      },
      semester: {
        namaSemester: "Semester Ganjil 2026/2027",
        kodeSemester: "20261",
      },
      pendataan: {
        namaInstansi: "PT Teknologi Nusantara",
        posisi: "Software Engineer Intern",
        jenisProgram: "MSIB",
        pembimbingLapangan: "Andi Wijaya",
        tanggalMulai: new Date("2026-08-01"),
        tanggalSelesai: new Date("2026-12-01"),
      },
      dosenPembimbing: {
        namaBergelar: "Dr. Rina Kartika, M.T.",
        nip: "198501012010122001",
      },
      entries: [
        {
          mingguKe: 1,
          tanggal: new Date("2026-08-07"),
          jenisCatatan: "MINGGUAN",
          deskripsiKegiatan: "Onboarding tim engineering dan setup repositori.",
          statusValidasi: "TERVALIDASI",
          catatanPembimbing: "Bagus, lanjutkan.",
        },
      ],
      generatedAt: new Date("2026-12-11"),
    });
    expect(buf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(buf.toString("ascii")).toContain("LOGBOOK KEGIATAN MBKM");
  });

  it("mengonversi subject file otomatis sesuai format brief untuk seluruh 7 slot", () => {
    const common = {
      namaMahasiswa: "Budi Santoso",
      namaInstansi: "PT Teknologi Nusantara",
    };
    expect(
      buildBerkasSubjectFileName({
        slotKey: "loa",
        ...common,
        fileUrl: "/api/uploads/berkas-akhir/abc.pdf",
      }),
    ).toBe("LoA_Budi Santoso.pdf");
    expect(
      buildBerkasSubjectFileName({
        slotKey: "logbook",
        ...common,
        fileUrl: "/api/uploads/berkas-akhir/abc.pdf",
      }),
    ).toBe("Logbook_Budi Santoso.pdf");
    expect(
      buildBerkasSubjectFileName({
        slotKey: "laporanMbkm",
        ...common,
        fileUrl: "/api/uploads/berkas-akhir/abc.pdf",
      }),
    ).toBe("Laporan_MBKM_Budi Santoso.pdf");
    expect(
      buildBerkasSubjectFileName({
        slotKey: "drafPks",
        ...common,
        fileUrl: "/api/uploads/berkas-akhir/abc.docx",
      }),
    ).toBe("PKS_PT Teknologi Nusantara.docx");
    expect(
      buildBerkasSubjectFileName({
        slotKey: "transkripInstansi",
        ...common,
        fileUrl: "/api/uploads/berkas-akhir/abc.pdf",
      }),
    ).toBe("Transkrip_Nilai_Budi Santoso.pdf");
    expect(
      buildBerkasSubjectFileName({
        slotKey: "presentasi",
        ...common,
        fileUrl: "https://drive.google.com/file/d/abc/view",
      }),
    ).toBe("https://drive.google.com/file/d/abc/view");
    expect(
      buildBerkasSubjectFileName({
        slotKey: "sertifikat",
        ...common,
        fileUrl: "/api/uploads/berkas-akhir/abc.pdf",
      }),
    ).toBe("Sertifikat_Kegiatan_Budi Santoso.pdf");
  });

  it("memvalidasi DEFAULT_PANDUAN_BERKAS dan updatePanduanBerkasSchema termasuk poin PKS ke-4", () => {
    expect(DEFAULT_PANDUAN_BERKAS.catatanPks).toHaveLength(4);
    expect(DEFAULT_PANDUAN_BERKAS.catatanPks[3]).toContain(
      "https://drive.google.com/drive/folders/1gVKEzZ6DY2hhym7tmpCNDo3WKx7oRWAd?usp=sharing",
    );

    const valid = updatePanduanBerkasSchema.safeParse({
      judulTranskrip: DEFAULT_PANDUAN_BERKAS.judulTranskrip,
      catatanTranskrip: DEFAULT_PANDUAN_BERKAS.catatanTranskrip,
      judulPks: DEFAULT_PANDUAN_BERKAS.judulPks,
      catatanPks: DEFAULT_PANDUAN_BERKAS.catatanPks,
    });
    expect(valid.success).toBe(true);

    const invalid = updatePanduanBerkasSchema.safeParse({
      judulTranskrip: "AB",
      catatanTranskrip: [],
      judulPks: DEFAULT_PANDUAN_BERKAS.judulPks,
      catatanPks: DEFAULT_PANDUAN_BERKAS.catatanPks,
    });
    expect(invalid.success).toBe(false);
  });
});

describe("Prisma Mock untuk BerkasAkhir", () => {
  it("memverifikasi prisma.berkasAkhir.upsert dan findUnique dipanggil dengan parameter yang tepat", async () => {
    const mockBerkas = {
      id: "22222222-2222-4222-8222-222222222222",
      pendataanId: validLengkapPayload.pendataanId,
      jumlahTerunggah: 5,
      progresPersen: 100,
      statusBerkas: "LENGKAP_DIKIRIM",
    };
    const upsertArgs = {
      where: { pendataanId: validLengkapPayload.pendataanId },
      create: {
        pendataanId: validLengkapPayload.pendataanId,
        loaUrl: validLengkapPayload.loaUrl,
        rubrikKonversiUrl: validLengkapPayload.rubrikKonversiUrl,
        laporanAkhirUrl: validLengkapPayload.laporanAkhirUrl,
        drafPksUrl: validLengkapPayload.drafPksUrl,
        transkripInstansiUrl: validLengkapPayload.transkripInstansiUrl,
        statusBerkas: "LENGKAP_DIKIRIM" as const,
      },
      update: {
        statusBerkas: "LENGKAP_DIKIRIM" as const,
      },
    };
    const findUniqueArgs = {
      where: { pendataanId: validLengkapPayload.pendataanId },
    };

    prismaMock.berkasAkhir.upsert.mockResolvedValue(mockBerkas);
    prismaMock.berkasAkhir.findUnique.mockResolvedValue(mockBerkas);

    const saved = await prisma.berkasAkhir.upsert(upsertArgs);
    const found = await prisma.berkasAkhir.findUnique(findUniqueArgs);

    expect(prismaMock.berkasAkhir.upsert).toHaveBeenCalledTimes(1);
    expect(prismaMock.berkasAkhir.upsert).toHaveBeenCalledWith(upsertArgs);
    expect(prismaMock.berkasAkhir.findUnique).toHaveBeenCalledTimes(1);
    expect(prismaMock.berkasAkhir.findUnique).toHaveBeenCalledWith(
      findUniqueArgs,
    );
    expect(saved).toEqual(mockBerkas);
    expect(found).toEqual(mockBerkas);
  });

  it("menangani error koneksi database saat membaca berkas akhir", async () => {
    prismaMock.berkasAkhir.findUnique.mockRejectedValue(
      new Error("Gagal terhubung ke MySQL Aiven"),
    );

    await expect(
      prisma.berkasAkhir.findUnique({
        where: { pendataanId: validLengkapPayload.pendataanId },
      }),
    ).rejects.toThrow("Gagal terhubung ke MySQL Aiven");
  });

  it("menangani error constraint relasi (P2003) saat menyimpan berkas akhir", async () => {
    const fkError = Object.assign(
      new Error("Foreign key constraint failed on pendataan_id"),
      { code: "P2003" },
    );
    prismaMock.berkasAkhir.upsert.mockRejectedValue(fkError);

    let caughtError: { code?: string; message?: string } | null = null;
    try {
      await prisma.berkasAkhir.upsert({
        where: { pendataanId: validLengkapPayload.pendataanId },
        create: {
          pendataanId: validLengkapPayload.pendataanId,
          statusBerkas: "DRAF",
        },
        update: {
          statusBerkas: "DRAF",
        },
      });
    } catch (error) {
      caughtError = error as { code?: string; message?: string };
    }

    expect(prismaMock.berkasAkhir.upsert).toHaveBeenCalledTimes(1);
    expect(caughtError?.code).toBe("P2003");
    expect(caughtError?.message).toBe(
      "Foreign key constraint failed on pendataan_id",
    );
  });
});
