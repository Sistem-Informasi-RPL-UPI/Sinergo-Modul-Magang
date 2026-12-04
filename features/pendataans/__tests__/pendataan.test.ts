import { describe, expect, it } from "vitest";
import { pendataanMagangSchema } from "@/features/pendataans/schemas/pendataan.schema";
import { prisma } from "@/libs/prisma";
import { prismaMock } from "@/tests/mocks/prisma-mock";

const validPendataanPayload = {
  semesterId: "11111111-1111-4111-8111-111111111111",
  dosenPembimbingId: "22222222-2222-4222-8222-222222222222",
  namaInstansi: "PT Teknologi Nusantara",
  alamatInstansi: "Jl. Pendidikan No. 15, Bandung",
  kontakInstansi: "hrd@teknologi-nusantara.id",
  posisi: "Software Engineer Intern",
  jenisProgram: "MSIB" as const,
  modeKegiatan: "HYBRID" as const,
  tanggalMulai: "2026-08-01",
  tanggalSelesai: "2026-12-01",
  fileLoaAwalUrl: "https://storage.example.com/loa/loa-mahasiswa.pdf",
  fileLoaAwalNama: "loa-mahasiswa.pdf",
  pernyataanBenar: true,
};

describe("pendataanMagangSchema", () => {
  it("menerima payload pendataan magang yang valid", () => {
    const result = pendataanMagangSchema.safeParse(validPendataanPayload);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.namaInstansi).toBe("PT Teknologi Nusantara");
      expect(result.data.tanggalMulai).toBeInstanceOf(Date);
    }
  });

  it("menolak payload jika tanggal selesai lebih awal dari tanggal mulai", () => {
    const result = pendataanMagangSchema.safeParse({
      ...validPendataanPayload,
      tanggalMulai: "2026-12-01",
      tanggalSelesai: "2026-08-01",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.tanggalSelesai).toBeDefined();
    }
  });

  it("menolak payload jika pernyataan kebenaran belum dicentang", () => {
    const result = pendataanMagangSchema.safeParse({
      ...validPendataanPayload,
      pernyataanBenar: false,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.pernyataanBenar).toBeDefined();
    }
  });
});

describe("Prisma Mock untuk PendataanMagang", () => {
  it("memungkinkan query pendataan dijalankan tanpa koneksi database asli", async () => {
    prismaMock.pendataanMagang.findUnique.mockResolvedValue({
      id: "33333333-3333-4333-8333-333333333333",
      statusPendataan: "MENUNGGU",
    });

    const record = await prisma.pendataanMagang.findUnique({
      where: { id: "33333333-3333-4333-8333-333333333333" },
    });

    expect(prismaMock.pendataanMagang.findUnique).toHaveBeenCalledTimes(1);
    expect(record).toEqual({
      id: "33333333-3333-4333-8333-333333333333",
      statusPendataan: "MENUNGGU",
    });
  });
});
