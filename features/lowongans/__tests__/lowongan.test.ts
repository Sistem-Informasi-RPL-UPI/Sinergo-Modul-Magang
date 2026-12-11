import { describe, expect, it } from "vitest";
import { lowonganMagangSchema } from "@/features/lowongans/schemas/lowongan.schema";
import { prisma } from "@/libs/prisma";
import { prismaMock } from "@/tests/mocks/prisma-mock";

const validLowonganPayload = {
  dosenPjId: "11111111-1111-4111-8111-111111111111",
  judulLowongan: "Frontend Engineer Intern",
  namaInstansi: "PT Inovasi Digital",
  posisiBidang: "Software Engineering",
  lokasiModeKerja: "Bandung · Hybrid",
  sumberLowongan: "MITRA_KAMPUS" as const,
  kontakInstansi: "recruitment@inovasidigital.id",
  deskripsi: "Mengembangkan antarmuka web berbasis Next.js dan TypeScript.",
  persyaratan: "Mahasiswa aktif minimal semester 5 dan memahami React.",
  logoUrl: "https://storage.example.com/logos/inovasi-digital.png",
  posterUrl: "https://storage.example.com/posters/inovasi-digital-poster.png",
  tautanPendaftaran: "https://karir.inovasidigital.id/magang/frontend",
  statusLowongan: "AKTIF" as const,
  batasTanggal: "2026-09-30",
};

describe("lowonganMagangSchema", () => {
  it("menerima payload lowongan magang yang valid", () => {
    const result = lowonganMagangSchema.safeParse(validLowonganPayload);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.judulLowongan).toBe("Frontend Engineer Intern");
      expect(result.data.batasTanggal).toBeInstanceOf(Date);
    }
  });

  it("menolak payload jika input wajib kosong", () => {
    const result = lowonganMagangSchema.safeParse({
      ...validLowonganPayload,
      judulLowongan: "   ",
      namaInstansi: "",
      deskripsi: "",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.judulLowongan).toBeDefined();
      expect(errors.namaInstansi).toBeDefined();
      expect(errors.deskripsi).toBeDefined();
    }
  });

  it("menolak payload jika format batas tanggal tidak valid", () => {
    const result = lowonganMagangSchema.safeParse({
      ...validLowonganPayload,
      batasTanggal: "tanggal-tidak-valid",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.batasTanggal).toBeDefined();
    }
  });

  it("menolak input null, undefined, dan payload kosong pada field wajib", () => {
    expect(lowonganMagangSchema.safeParse(null).success).toBe(false);
    expect(lowonganMagangSchema.safeParse(undefined).success).toBe(false);

    const result = lowonganMagangSchema.safeParse({
      ...validLowonganPayload,
      judulLowongan: null,
      namaInstansi: undefined,
      persyaratan: null,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.judulLowongan).toBeDefined();
      expect(errors.namaInstansi).toBeDefined();
      expect(errors.persyaratan).toBeDefined();
    }
  });

  it("menolak tipe data yang salah dan enum yang tidak valid", () => {
    const result = lowonganMagangSchema.safeParse({
      ...validLowonganPayload,
      judulLowongan: 12345,
      kontakInstansi: { email: "hr@example.com" },
      sumberLowongan: "EKSTERNAL",
      statusLowongan: "DIHAPUS",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.judulLowongan).toBeDefined();
      expect(errors.kontakInstansi).toBeDefined();
      expect(errors.sumberLowongan).toBeDefined();
      expect(errors.statusLowongan).toBeDefined();
    }
  });

  it("menolak string yang melebihi batas panjang kolom database", () => {
    const result = lowonganMagangSchema.safeParse({
      ...validLowonganPayload,
      judulLowongan: "A".repeat(151),
      posisiBidang: "B".repeat(101),
      logoUrl: `https://storage.example.com/${"c".repeat(240)}`,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.judulLowongan).toBeDefined();
      expect(errors.posisiBidang).toBeDefined();
      expect(errors.logoUrl).toBeDefined();
    }
  });

  it("menolak tautanPendaftaran jika bukan URL http(s) yang valid", () => {
    const result = lowonganMagangSchema.safeParse({
      ...validLowonganPayload,
      tautanPendaftaran: "karir.inovasidigital.id/tanpa-protokol",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.tautanPendaftaran).toBeDefined();
    }
  });

  it("menerima payload tanpa posterUrl dan tautanPendaftaran (opsional)", () => {
    const result = lowonganMagangSchema.safeParse({
      ...validLowonganPayload,
      posterUrl: null,
      tautanPendaftaran: null,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.posterUrl).toBeNull();
      expect(result.data.tautanPendaftaran).toBeNull();
    }
  });
});

describe("Prisma Mock untuk LowonganMagang", () => {
  it("memverifikasi prisma.lowonganMagang.create dan findMany dipanggil dengan parameter yang tepat", async () => {
    const mockLowongan = {
      id: "22222222-2222-4222-8222-222222222222",
      judulLowongan: "Frontend Engineer Intern",
      statusLowongan: "AKTIF",
    };
    const createArgs = {
      data: {
        pembuatUserId: "33333333-3333-4333-8333-333333333333",
        judulLowongan: validLowonganPayload.judulLowongan,
        namaInstansi: validLowonganPayload.namaInstansi,
        posisiBidang: validLowonganPayload.posisiBidang,
        lokasiModeKerja: validLowonganPayload.lokasiModeKerja,
        kontakInstansi: validLowonganPayload.kontakInstansi,
        deskripsi: validLowonganPayload.deskripsi,
        persyaratan: validLowonganPayload.persyaratan,
      },
    };
    const findManyArgs = {
      where: { statusLowongan: "AKTIF" as const },
      orderBy: { createdAt: "desc" as const },
    };

    prismaMock.lowonganMagang.create.mockResolvedValue(mockLowongan);
    prismaMock.lowonganMagang.findMany.mockResolvedValue([mockLowongan]);

    const created = await prisma.lowonganMagang.create(createArgs);
    const list = await prisma.lowonganMagang.findMany(findManyArgs);

    expect(prismaMock.lowonganMagang.create).toHaveBeenCalledTimes(1);
    expect(prismaMock.lowonganMagang.create).toHaveBeenCalledWith(createArgs);
    expect(prismaMock.lowonganMagang.findMany).toHaveBeenCalledTimes(1);
    expect(prismaMock.lowonganMagang.findMany).toHaveBeenCalledWith(
      findManyArgs,
    );
    expect(created).toEqual(mockLowongan);
    expect(list).toHaveLength(1);
  });

  it("menangani error koneksi database saat mengambil daftar lowongan", async () => {
    prismaMock.lowonganMagang.findMany.mockRejectedValue(
      new Error("Koneksi database Aiven terputus"),
    );

    let caughtError: Error | null = null;
    try {
      await prisma.lowonganMagang.findMany({
        where: { statusLowongan: "AKTIF" },
      });
    } catch (error) {
      caughtError = error as Error;
    }

    expect(prismaMock.lowonganMagang.findMany).toHaveBeenCalledTimes(1);
    expect(caughtError).toBeInstanceOf(Error);
    expect(caughtError?.message).toBe("Koneksi database Aiven terputus");
  });
});
