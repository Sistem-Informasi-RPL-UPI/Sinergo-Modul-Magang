import {
  StatusPendataan,
  StatusValidasiLogbook,
} from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  createMahasiswaLogbook,
  updateMahasiswaLogbook,
} from "@/features/logbooks/services/logbook.server";
import type { ApiAuthContext } from "@/libs/api-auth";
import { prismaMock } from "@/tests/mocks/prisma-mock";

const mahasiswaContext: ApiAuthContext = {
  user: {
    id: "u-mhs-1",
    ssoSub: "sub-mhs-1",
    email: "mahasiswa.rpl@students.upi.edu",
    nama: "Mahasiswa RPL",
    nipNim: "2105001",
    role: "MAHASISWA",
    ssoRawRole: "Mahasiswa",
  },
  mahasiswa: {
    id: "mhs-1",
    nim: "2105001",
    prodi: "Rekayasa Perangkat Lunak",
    angkatan: 2021,
    statusAktif: true,
  },
  dosen: null,
};

describe("createMahasiswaLogbook (Integration Test · Stub Prisma & Anti-Duplikasi)", () => {
  it("menolak pembuatan logbook jika mingguKe pada jenisCatatan yang sama sudah ada (409)", async () => {
    prismaMock.periodeSemester.findFirst.mockResolvedValue({
      id: "sem-1",
      isAktif: true,
    });
    prismaMock.pendataanMagang.findUnique.mockResolvedValue({
      id: "pd-1",
      statusPendataan: StatusPendataan.TERVERIFIKASI,
      tanggalMulai: new Date("2026-09-01"),
      tanggalSelesai: new Date("2026-12-31"),
    });
    prismaMock.logbook.findFirst.mockResolvedValue({
      id: "lb-existing",
    });

    await expect(
      createMahasiswaLogbook(mahasiswaContext, {
        jenisCatatan: "MINGGUAN",
        tanggal: new Date("2026-09-05"),
        mingguKe: 1,
        deskripsiKegiatan: "Mengerjakan modul autentikasi dan unit testing.",
        fotoBuktiUrl:
          "/api/uploads/logbook-bukti/11111111-1111-4111-8111-111111111111.jpg",
        namaFileBukti: "bukti.jpg",
      }),
    ).rejects.toMatchObject({ status: 409 });

    expect(prismaMock.logbook.create).not.toHaveBeenCalled();
  });

  it("menolak pembuatan logbook mingguan jika tanggal tidak sesuai dengan mingguKe (400)", async () => {
    prismaMock.periodeSemester.findFirst.mockResolvedValue({
      id: "sem-1",
      isAktif: true,
    });
    prismaMock.pendataanMagang.findUnique.mockResolvedValue({
      id: "pd-1",
      statusPendataan: StatusPendataan.TERVERIFIKASI,
      tanggalMulai: new Date("2026-09-01"),
      tanggalSelesai: new Date("2026-12-31"),
    });

    await expect(
      createMahasiswaLogbook(mahasiswaContext, {
        jenisCatatan: "MINGGUAN",
        tanggal: new Date("2026-09-10"), // Minggu ke-2
        mingguKe: 1,
        deskripsiKegiatan: "Mengerjakan modul autentikasi dan unit testing.",
        fotoBuktiUrl:
          "/api/uploads/logbook-bukti/11111111-1111-4111-8111-111111111111.jpg",
        namaFileBukti: "bukti.jpg",
      }),
    ).rejects.toMatchObject({ status: 400 });

    expect(prismaMock.logbook.create).not.toHaveBeenCalled();
  });

  it("menolak pembuatan rekap bulanan jika tanggal rekap tidak sesuai bulanKe atau melebihi durasi magang (400)", async () => {
    prismaMock.periodeSemester.findFirst.mockResolvedValue({
      id: "sem-1",
      isAktif: true,
    });
    prismaMock.pendataanMagang.findUnique.mockResolvedValue({
      id: "pd-1",
      statusPendataan: StatusPendataan.TERVERIFIKASI,
      tanggalMulai: new Date("2026-09-01"),
      tanggalSelesai: new Date("2026-12-31"),
    });

    await expect(
      createMahasiswaLogbook(mahasiswaContext, {
        jenisCatatan: "REKAP_BULANAN",
        tanggal: new Date("2026-10-20"), // Bulan ke-2
        mingguKe: 1,
        deskripsiKegiatan: "Rekap bulanan kegiatan bulan Oktober 2026.",
        fotoBuktiUrl:
          "/api/uploads/logbook-bukti/11111111-1111-4111-8111-111111111111.jpg",
        namaFileBukti: "bukti.jpg",
      }),
    ).rejects.toMatchObject({ status: 400 });

    await expect(
      createMahasiswaLogbook(mahasiswaContext, {
        jenisCatatan: "REKAP_BULANAN",
        tanggal: new Date("2026-12-20"),
        mingguKe: 5, // Maksimal 4 bulan (Sep-Des)
        deskripsiKegiatan: "Rekap bulanan kegiatan melebihi jumlah bulan magang.",
        fotoBuktiUrl:
          "/api/uploads/logbook-bukti/11111111-1111-4111-8111-111111111111.jpg",
        namaFileBukti: "bukti.jpg",
      }),
    ).rejects.toMatchObject({ status: 400 });

    expect(prismaMock.logbook.create).not.toHaveBeenCalled();
  });

  it("menolak pembaruan logbook jika tanggal baru tidak sesuai mingguKe eksisting (400)", async () => {
    prismaMock.logbook.findUnique.mockResolvedValue({
      id: "lb-1",
      pendataanId: "pd-1",
      jenisCatatan: "MINGGUAN",
      tanggal: new Date("2026-09-03"),
      mingguKe: 1,
      statusValidasi: StatusValidasiLogbook.MENUNGGU_VALIDASI,
      fotoBuktiUrl:
        "/api/uploads/logbook-bukti/11111111-1111-4111-8111-111111111111.jpg",
      pendataan: {
        mahasiswaId: "mhs-1",
        tanggalMulai: new Date("2026-09-01"),
        tanggalSelesai: new Date("2026-12-31"),
      },
    });

    await expect(
      updateMahasiswaLogbook(mahasiswaContext, "lb-1", {
        tanggal: new Date("2026-09-15"), // Minggu ke-3, sedangkan eksisting mingguKe=1
      }),
    ).rejects.toMatchObject({ status: 400 });

    expect(prismaMock.logbook.update).not.toHaveBeenCalled();
  });

  it("menolak pembuatan logbook jika tanggal di luar periode magang (400)", async () => {
    prismaMock.periodeSemester.findFirst.mockResolvedValue({
      id: "sem-1",
      isAktif: true,
    });
    prismaMock.pendataanMagang.findUnique.mockResolvedValue({
      id: "pd-1",
      statusPendataan: StatusPendataan.TERVERIFIKASI,
      tanggalMulai: new Date("2026-09-01"),
      tanggalSelesai: new Date("2026-12-31"),
    });

    await expect(
      createMahasiswaLogbook(mahasiswaContext, {
        jenisCatatan: "REKAP_BULANAN",
        tanggal: new Date("2026-07-01"),
        mingguKe: 1,
        deskripsiKegiatan: "Rekap bulanan di luar rentang periode magang.",
        fotoBuktiUrl:
          "/api/uploads/logbook-bukti/11111111-1111-4111-8111-111111111111.jpg",
        namaFileBukti: "bukti.jpg",
      }),
    ).rejects.toMatchObject({ status: 400 });

    expect(prismaMock.logbook.create).not.toHaveBeenCalled();
  });

  it("menolak pembuatan logbook minggu/bulan ke-2 jika ke-1 belum diisi (400)", async () => {
    prismaMock.periodeSemester.findFirst.mockResolvedValue({
      id: "sem-1",
      isAktif: true,
    });
    prismaMock.pendataanMagang.findUnique.mockResolvedValue({
      id: "pd-1",
      statusPendataan: StatusPendataan.TERVERIFIKASI,
      tanggalMulai: new Date("2026-09-01"),
      tanggalSelesai: new Date("2026-12-31"),
    });
    prismaMock.logbook.findFirst.mockResolvedValue(null);
    prismaMock.logbook.findMany.mockResolvedValue([]);

    await expect(
      createMahasiswaLogbook(mahasiswaContext, {
        jenisCatatan: "MINGGUAN",
        tanggal: new Date("2026-09-10"), // Minggu ke-2
        mingguKe: 2,
        deskripsiKegiatan: "Mengerjakan modul autentikasi dan unit testing.",
        fotoBuktiUrl:
          "/api/uploads/logbook-bukti/11111111-1111-4111-8111-111111111111.jpg",
        namaFileBukti: "bukti.jpg",
      }),
    ).rejects.toMatchObject({ status: 400 });

    await expect(
      createMahasiswaLogbook(mahasiswaContext, {
        jenisCatatan: "REKAP_BULANAN",
        tanggal: new Date("2026-10-15"), // Bulan ke-2
        mingguKe: 2,
        deskripsiKegiatan: "Rekap bulanan kegiatan bulan Oktober 2026.",
        fotoBuktiUrl:
          "/api/uploads/logbook-bukti/11111111-1111-4111-8111-111111111111.jpg",
        namaFileBukti: "bukti.jpg",
      }),
    ).rejects.toMatchObject({ status: 400 });

    expect(prismaMock.logbook.create).not.toHaveBeenCalled();
  });

  it("mengizinkan pembuatan logbook minggu ke-2 jika minggu ke-1 sudah diisi", async () => {
    prismaMock.periodeSemester.findFirst.mockResolvedValue({
      id: "sem-1",
      isAktif: true,
    });
    prismaMock.pendataanMagang.findUnique.mockResolvedValue({
      id: "pd-1",
      statusPendataan: StatusPendataan.TERVERIFIKASI,
      tanggalMulai: new Date("2026-09-01"),
      tanggalSelesai: new Date("2026-12-31"),
    });
    prismaMock.logbook.findFirst.mockResolvedValue(null);
    prismaMock.logbook.findMany.mockResolvedValue([{ mingguKe: 1 }]);
    prismaMock.logbook.create.mockResolvedValue({
      id: "lb-2",
      pendataanId: "pd-1",
      jenisCatatan: "MINGGUAN",
      tanggal: new Date("2026-09-10"),
      mingguKe: 2,
      deskripsiKegiatan: "Mengerjakan modul autentikasi dan unit testing.",
      fotoBuktiUrl:
        "/api/uploads/logbook-bukti/11111111-1111-4111-8111-111111111111.jpg",
      namaFileBukti: "bukti.jpg",
      statusValidasi: StatusValidasiLogbook.MENUNGGU_VALIDASI,
      catatanPembimbing: null,
      validatedAt: null,
      validatedByDosen: null,
      createdAt: new Date("2026-09-10T00:00:00.000Z"),
      updatedAt: new Date("2026-09-10T00:00:00.000Z"),
      pendataan: {
        id: "pd-1",
        namaInstansi: "PT Contoh",
        posisi: "Frontend Intern",
        tanggalMulai: new Date("2026-09-01"),
        tanggalSelesai: new Date("2026-12-31"),
        dosenPembimbingId: "dsn-1",
        mahasiswa: {
          id: "mhs-1",
          nim: "2105001",
          angkatan: 2021,
          user: { nama: "Mahasiswa RPL" },
        },
      },
    });

    const created = await createMahasiswaLogbook(mahasiswaContext, {
      jenisCatatan: "MINGGUAN",
      tanggal: new Date("2026-09-10"),
      mingguKe: 2,
      deskripsiKegiatan: "Mengerjakan modul autentikasi dan unit testing.",
      fotoBuktiUrl:
        "/api/uploads/logbook-bukti/11111111-1111-4111-8111-111111111111.jpg",
      namaFileBukti: "bukti.jpg",
    });

    expect(created.mingguKe).toBe(2);
    expect(prismaMock.logbook.create).toHaveBeenCalledTimes(1);
  });

  it("menolak pembaruan logbook ke minggu ke-2 jika minggu ke-1 tidak tersedia (400)", async () => {
    prismaMock.logbook.findUnique.mockResolvedValue({
      id: "lb-1",
      pendataanId: "pd-1",
      jenisCatatan: "MINGGUAN",
      tanggal: new Date("2026-09-03"),
      mingguKe: 1,
      statusValidasi: StatusValidasiLogbook.MENUNGGU_VALIDASI,
      fotoBuktiUrl:
        "/api/uploads/logbook-bukti/11111111-1111-4111-8111-111111111111.jpg",
      pendataan: {
        mahasiswaId: "mhs-1",
        tanggalMulai: new Date("2026-09-01"),
        tanggalSelesai: new Date("2026-12-31"),
      },
    });
    prismaMock.logbook.findFirst.mockResolvedValue(null);
    prismaMock.logbook.findMany.mockResolvedValue([]);

    await expect(
      updateMahasiswaLogbook(mahasiswaContext, "lb-1", {
        tanggal: new Date("2026-09-10"),
        mingguKe: 2,
      }),
    ).rejects.toMatchObject({ status: 400 });

    expect(prismaMock.logbook.update).not.toHaveBeenCalled();
  });
});
