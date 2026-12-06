import { StatusPendataan } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { createMahasiswaLogbook } from "@/features/logbooks/services/logbook.server";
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
        tanggal: new Date("2026-09-10"),
        mingguKe: 1,
        deskripsiKegiatan: "Mengerjakan modul autentikasi dan unit testing.",
        fotoBuktiUrl:
          "/api/uploads/logbook-bukti/11111111-1111-4111-8111-111111111111.jpg",
        namaFileBukti: "bukti.jpg",
      }),
    ).rejects.toMatchObject({ status: 409 });

    expect(prismaMock.logbook.create).not.toHaveBeenCalled();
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
});
