import { describe, expect, it } from "vitest";
import {
  nilaiRubrikItemSchema,
  penilaianKonversiSchema,
} from "@/features/penilaians/schemas/penilaian.schema";
import { prisma } from "@/libs/prisma";
import { prismaMock } from "@/tests/mocks/prisma-mock";

const validPenilaianPayload = {
  pendataanId: "11111111-1111-4111-8111-111111111111",
  matakuliahId: "22222222-2222-4222-8222-222222222222",
  sksKonversi: 3,
  tingkatKesesuaian: "SANGAT_SESUAI" as const,
  nilaiInstansiRef: 90,
  nilaiDosen: 88,
  nilaiAkhir: 89,
  nilaiHuruf: "A",
  catatanDosenPengampu: "Capaian proyek sesuai dengan CPMK mata kuliah.",
  statusPenilaian: "DIPUBLIKASIKAN" as const,
  nilaiRubriks: [
    {
      komponenRubrikId: "33333333-3333-4333-8333-333333333333",
      skor: 88,
    },
  ],
};

describe("penilaianKonversiSchema", () => {
  it("menerima payload penilaian konversi yang valid dan lengkap untuk publikasi", () => {
    const result = penilaianKonversiSchema.safeParse(validPenilaianPayload);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.nilaiAkhir).toBe(89);
      expect(result.data.nilaiRubriks).toHaveLength(1);
    }
  });

  it("menolak payload jika skor rubrik di luar rentang 0-100 atau SKS tidak valid", () => {
    const result = penilaianKonversiSchema.safeParse({
      ...validPenilaianPayload,
      sksKonversi: 0,
      nilaiRubriks: [
        {
          komponenRubrikId: "33333333-3333-4333-8333-333333333333",
          skor: 120,
        },
      ],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.sksKonversi).toBeDefined();
      expect(errors.nilaiRubriks).toBeDefined();
    }
  });

  it("menolak publikasi jika nilai akhir, nilai huruf, atau rubrik belum diisi", () => {
    const result = penilaianKonversiSchema.safeParse({
      pendataanId: validPenilaianPayload.pendataanId,
      matakuliahId: validPenilaianPayload.matakuliahId,
      sksKonversi: 3,
      nilaiDosen: 85,
      nilaiAkhir: null,
      nilaiHuruf: "",
      statusPenilaian: "DIPUBLIKASIKAN",
      nilaiRubriks: [],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.nilaiAkhir).toBeDefined();
      expect(errors.nilaiHuruf).toBeDefined();
      expect(errors.nilaiRubriks).toBeDefined();
    }
  });

  it("menolak input null atau undefined pada payload maupun field wajib", () => {
    expect(penilaianKonversiSchema.safeParse(null).success).toBe(false);
    expect(penilaianKonversiSchema.safeParse(undefined).success).toBe(false);

    const result = penilaianKonversiSchema.safeParse({
      ...validPenilaianPayload,
      pendataanId: null,
      matakuliahId: undefined,
      sksKonversi: null,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.pendataanId).toBeDefined();
      expect(errors.matakuliahId).toBeDefined();
      expect(errors.sksKonversi).toBeDefined();
    }
  });

  it("menolak tipe data salah, bilangan desimal pada SKS, dan enum tidak valid", () => {
    const wrongTypeResult = penilaianKonversiSchema.safeParse({
      ...validPenilaianPayload,
      sksKonversi: "tiga",
      nilaiDosen: "bagus",
      nilaiHuruf: 95,
      tingkatKesesuaian: "TIDAK_SESUAI",
      nilaiRubriks: "bukan-array",
    });

    expect(wrongTypeResult.success).toBe(false);
    if (!wrongTypeResult.success) {
      const errors = wrongTypeResult.error.flatten().fieldErrors;
      expect(errors.sksKonversi).toBeDefined();
      expect(errors.nilaiDosen).toBeDefined();
      expect(errors.nilaiHuruf).toBeDefined();
      expect(errors.tingkatKesesuaian).toBeDefined();
      expect(errors.nilaiRubriks).toBeDefined();
    }

    const decimalSksResult = penilaianKonversiSchema.safeParse({
      ...validPenilaianPayload,
      sksKonversi: 3.5,
    });
    expect(decimalSksResult.success).toBe(false);

    const negativeScoreResult = nilaiRubrikItemSchema.safeParse({
      komponenRubrikId: "33333333-3333-4333-8333-333333333333",
      skor: "delapan-puluh",
    });
    expect(negativeScoreResult.success).toBe(false);
  });

  it("menolak nilaiHuruf yang melebihi 3 karakter dan sksKonversi di atas 24", () => {
    const result = penilaianKonversiSchema.safeParse({
      ...validPenilaianPayload,
      sksKonversi: 25,
      nilaiHuruf: "ABCD",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.sksKonversi).toBeDefined();
      expect(errors.nilaiHuruf).toBeDefined();
    }
  });
});

describe("Prisma Mock untuk KonversiMataKuliah", () => {
  it("memverifikasi prisma.konversiMataKuliah.upsert dan nilaiRubrikMahasiswa.create dipanggil dengan parameter yang tepat", async () => {
    const mockKonversi = {
      id: "44444444-4444-4444-8444-444444444444",
      pendataanId: validPenilaianPayload.pendataanId,
      matakuliahId: validPenilaianPayload.matakuliahId,
      statusPenilaian: "DIPUBLIKASIKAN",
      nilaiHuruf: "A",
    };
    const mockRubrik = {
      id: "55555555-5555-4555-8555-555555555555",
      konversiMkId: mockKonversi.id,
      komponenRubrikId: validPenilaianPayload.nilaiRubriks[0].komponenRubrikId,
      skor: 88,
    };

    const upsertArgs = {
      where: {
        pendataanId_matakuliahId: {
          pendataanId: validPenilaianPayload.pendataanId,
          matakuliahId: validPenilaianPayload.matakuliahId,
        },
      },
      create: {
        pendataanId: validPenilaianPayload.pendataanId,
        matakuliahId: validPenilaianPayload.matakuliahId,
        sksKonversi: validPenilaianPayload.sksKonversi,
        statusPenilaian: "DIPUBLIKASIKAN" as const,
      },
      update: {
        statusPenilaian: "DIPUBLIKASIKAN" as const,
      },
    };
    const createRubrikArgs = {
      data: {
        konversiMkId: mockKonversi.id,
        komponenRubrikId: validPenilaianPayload.nilaiRubriks[0].komponenRubrikId,
        skor: validPenilaianPayload.nilaiRubriks[0].skor,
      },
    };

    prismaMock.konversiMataKuliah.upsert.mockResolvedValue(mockKonversi);
    prismaMock.nilaiRubrikMahasiswa.create.mockResolvedValue(mockRubrik);

    const savedKonversi = await prisma.konversiMataKuliah.upsert(upsertArgs);
    const savedRubrik =
      await prisma.nilaiRubrikMahasiswa.create(createRubrikArgs);

    expect(prismaMock.konversiMataKuliah.upsert).toHaveBeenCalledTimes(1);
    expect(prismaMock.konversiMataKuliah.upsert).toHaveBeenCalledWith(
      upsertArgs,
    );
    expect(prismaMock.nilaiRubrikMahasiswa.create).toHaveBeenCalledTimes(1);
    expect(prismaMock.nilaiRubrikMahasiswa.create).toHaveBeenCalledWith(
      createRubrikArgs,
    );
    expect(savedKonversi.nilaiHuruf).toBe("A");
    expect(savedRubrik.skor).toBe(88);
  });

  it("menangani error koneksi database saat transaksi penilaian konversi gagal", async () => {
    prismaMock.$transaction.mockRejectedValue(
      new Error("Transaksi penilaian dibatalkan karena koneksi terputus"),
    );

    await expect(prisma.$transaction([])).rejects.toThrow(
      "Transaksi penilaian dibatalkan karena koneksi terputus",
    );
    expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
  });

  it("menangani error duplikasi skor komponen rubrik (P2002)", async () => {
    const duplicateError = Object.assign(
      new Error("Unique constraint failed on nilai_rubrik_mahasiswa"),
      { code: "P2002" },
    );
    prismaMock.nilaiRubrikMahasiswa.create.mockRejectedValue(duplicateError);

    let caughtError: { code?: string; message?: string } | null = null;
    try {
      await prisma.nilaiRubrikMahasiswa.create({
        data: {
          konversiMkId: "44444444-4444-4444-8444-444444444444",
          komponenRubrikId:
            validPenilaianPayload.nilaiRubriks[0].komponenRubrikId,
          skor: 88,
        },
      });
    } catch (error) {
      caughtError = error as { code?: string; message?: string };
    }

    expect(prismaMock.nilaiRubrikMahasiswa.create).toHaveBeenCalledTimes(1);
    expect(caughtError?.code).toBe("P2002");
    expect(caughtError?.message).toBe(
      "Unique constraint failed on nilai_rubrik_mahasiswa",
    );
  });
});
