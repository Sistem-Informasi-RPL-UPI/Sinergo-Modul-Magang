import { describe, expect, it } from "vitest";
import {
  logbookSchema,
  validasiLogbookSchema,
} from "@/features/logbooks/schemas/logbook.schema";
import { prisma } from "@/libs/prisma";
import { prismaMock } from "@/tests/mocks/prisma-mock";

const validLogbookPayload = {
  pendataanId: "11111111-1111-4111-8111-111111111111",
  jenisCatatan: "MINGGUAN" as const,
  tanggal: "2026-08-15",
  mingguKe: 2,
  deskripsiKegiatan:
    "Mengimplementasikan komponen tabel logbook dan integrasi validasi form.",
  fotoBuktiUrl: "https://storage.example.com/logbooks/bukti-minggu-2.jpg",
  namaFileBukti: "bukti-minggu-2.jpg",
};

describe("logbookSchema", () => {
  it("menerima payload logbook kegiatan yang valid", () => {
    const result = logbookSchema.safeParse(validLogbookPayload);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.mingguKe).toBe(2);
      expect(result.data.tanggal).toBeInstanceOf(Date);
    }
  });

  it("menolak payload jika deskripsi kegiatan atau bukti foto kosong", () => {
    const result = logbookSchema.safeParse({
      ...validLogbookPayload,
      deskripsiKegiatan: "   ",
      fotoBuktiUrl: "",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.deskripsiKegiatan).toBeDefined();
      expect(errors.fotoBuktiUrl).toBeDefined();
    }
  });

  it("menolak payload jika format tanggal tidak valid atau mingguKe kurang dari 1", () => {
    const result = logbookSchema.safeParse({
      ...validLogbookPayload,
      tanggal: "bukan-tanggal",
      mingguKe: 0,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.tanggal).toBeDefined();
      expect(errors.mingguKe).toBeDefined();
    }
  });

  it("menolak input null atau undefined pada payload maupun field wajib", () => {
    expect(logbookSchema.safeParse(null).success).toBe(false);
    expect(logbookSchema.safeParse(undefined).success).toBe(false);

    const result = logbookSchema.safeParse({
      ...validLogbookPayload,
      pendataanId: null,
      deskripsiKegiatan: undefined,
      namaFileBukti: null,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.pendataanId).toBeDefined();
      expect(errors.deskripsiKegiatan).toBeDefined();
      expect(errors.namaFileBukti).toBeDefined();
    }
  });

  it("menolak tipe data salah, bilangan desimal, dan mingguKe melebihi batas", () => {
    const wrongTypeResult = logbookSchema.safeParse({
      ...validLogbookPayload,
      mingguKe: "dua",
      deskripsiKegiatan: 12345,
      jenisCatatan: "HARIAN",
    });

    expect(wrongTypeResult.success).toBe(false);
    if (!wrongTypeResult.success) {
      const errors = wrongTypeResult.error.flatten().fieldErrors;
      expect(errors.mingguKe).toBeDefined();
      expect(errors.deskripsiKegiatan).toBeDefined();
      expect(errors.jenisCatatan).toBeDefined();
    }

    const outOfRangeResult = logbookSchema.safeParse({
      ...validLogbookPayload,
      mingguKe: 53,
    });
    expect(outOfRangeResult.success).toBe(false);

    const nonIntegerResult = logbookSchema.safeParse({
      ...validLogbookPayload,
      mingguKe: 2.5,
    });
    expect(nonIntegerResult.success).toBe(false);
  });

  it("menolak URL atau nama file bukti yang terlalu panjang", () => {
    const result = logbookSchema.safeParse({
      ...validLogbookPayload,
      fotoBuktiUrl: `https://storage.example.com/${"x".repeat(240)}`,
      namaFileBukti: `${"f".repeat(148)}.jpg`,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.fotoBuktiUrl).toBeDefined();
      expect(errors.namaFileBukti).toBeDefined();
    }
  });
});

describe("validasiLogbookSchema", () => {
  it("menolak status PERLU_REVISI jika catatan pembimbing kosong", () => {
    const result = validasiLogbookSchema.safeParse({
      statusValidasi: "PERLU_REVISI",
      catatanPembimbing: "",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(
        result.error.flatten().fieldErrors.catatanPembimbing,
      ).toBeDefined();
    }
  });

  it("menerima status TERVALIDASI tanpa catatan pembimbing", () => {
    const result = validasiLogbookSchema.safeParse({
      statusValidasi: "TERVALIDASI",
    });

    expect(result.success).toBe(true);
  });

  it("menolak status validasi null atau tipe catatanPembimbing yang salah", () => {
    const result = validasiLogbookSchema.safeParse({
      statusValidasi: null,
      catatanPembimbing: 404,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.statusValidasi).toBeDefined();
      expect(errors.catatanPembimbing).toBeDefined();
    }
  });
});

describe("Prisma Mock untuk Logbook", () => {
  it("memverifikasi prisma.logbook.create dan update dipanggil dengan parameter yang tepat", async () => {
    const mockLogbook = {
      id: "22222222-2222-4222-8222-222222222222",
      pendataanId: validLogbookPayload.pendataanId,
      statusValidasi: "MENUNGGU_VALIDASI",
    };
    const createArgs = {
      data: {
        pendataanId: validLogbookPayload.pendataanId,
        tanggal: new Date(validLogbookPayload.tanggal),
        mingguKe: validLogbookPayload.mingguKe,
        deskripsiKegiatan: validLogbookPayload.deskripsiKegiatan,
        fotoBuktiUrl: validLogbookPayload.fotoBuktiUrl,
        namaFileBukti: validLogbookPayload.namaFileBukti,
      },
    };
    const updateArgs = {
      where: { id: mockLogbook.id },
      data: { statusValidasi: "TERVALIDASI" as const },
    };

    prismaMock.logbook.create.mockResolvedValue(mockLogbook);
    prismaMock.logbook.update.mockResolvedValue({
      ...mockLogbook,
      statusValidasi: "TERVALIDASI",
    });

    const created = await prisma.logbook.create(createArgs);
    const updated = await prisma.logbook.update(updateArgs);

    expect(prismaMock.logbook.create).toHaveBeenCalledTimes(1);
    expect(prismaMock.logbook.create).toHaveBeenCalledWith(createArgs);
    expect(prismaMock.logbook.update).toHaveBeenCalledTimes(1);
    expect(prismaMock.logbook.update).toHaveBeenCalledWith(updateArgs);
    expect(created.statusValidasi).toBe("MENUNGGU_VALIDASI");
    expect(updated.statusValidasi).toBe("TERVALIDASI");
  });

  it("menangani error koneksi database saat menyimpan logbook baru", async () => {
    prismaMock.logbook.create.mockRejectedValue(
      new Error("Database timeout saat menyimpan logbook"),
    );

    await expect(
      prisma.logbook.create({
        data: {
          pendataanId: validLogbookPayload.pendataanId,
          tanggal: new Date(validLogbookPayload.tanggal),
          mingguKe: validLogbookPayload.mingguKe,
          deskripsiKegiatan: validLogbookPayload.deskripsiKegiatan,
          fotoBuktiUrl: validLogbookPayload.fotoBuktiUrl,
          namaFileBukti: validLogbookPayload.namaFileBukti,
        },
      }),
    ).rejects.toThrow("Database timeout saat menyimpan logbook");
  });

  it("menangani error data tidak ditemukan (P2025) saat validasi logbook", async () => {
    const notFoundError = Object.assign(
      new Error("Record to update not found"),
      { code: "P2025" },
    );
    prismaMock.logbook.update.mockRejectedValue(notFoundError);

    let caughtCode: string | undefined;
    try {
      await prisma.logbook.update({
        where: { id: "99999999-9999-4999-8999-999999999999" },
        data: { statusValidasi: "TERVALIDASI" },
      });
    } catch (error) {
      caughtCode = (error as { code?: string }).code;
    }

    expect(prismaMock.logbook.update).toHaveBeenCalledTimes(1);
    expect(caughtCode).toBe("P2025");
  });
});
