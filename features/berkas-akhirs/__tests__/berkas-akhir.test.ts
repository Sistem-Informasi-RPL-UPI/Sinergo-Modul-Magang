import { describe, expect, it } from "vitest";
import { berkasAkhirSchema } from "@/features/berkas-akhirs/schemas/berkas-akhir.schema";
import { prisma } from "@/libs/prisma";
import { prismaMock } from "@/tests/mocks/prisma-mock";

const validLengkapPayload = {
  pendataanId: "11111111-1111-4111-8111-111111111111",
  loaUrl: "https://storage.example.com/berkas/loa-akhir.pdf",
  rubrikKonversiUrl: "https://storage.example.com/berkas/rubrik-konversi.pdf",
  laporanAkhirUrl: "https://storage.example.com/berkas/laporan-akhir.pdf",
  drafPksUrl: "https://storage.example.com/berkas/draf-pks.pdf",
  transkripInstansiUrl: "https://storage.example.com/berkas/transkrip.pdf",
  sertifikatUrl: null,
  nilaiInstansi: 92.5,
  statusBerkas: "LENGKAP_DIKIRIM" as const,
};

describe("berkasAkhirSchema", () => {
  it("menerima payload LENGKAP_DIKIRIM jika 5 dokumen wajib terisi tanpa sertifikat opsional", () => {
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
