import { describe, expect, it } from "vitest";
import { replaceMatakuliahRubrik } from "@/features/penilaians/services/rubrik.server";
import type { ApiAuthContext } from "@/libs/api-auth";
import { prismaMock } from "@/tests/mocks/prisma-mock";

const dosenContext: ApiAuthContext = {
  user: {
    id: "u-dosen-1",
    ssoSub: "sub-dosen-1",
    email: "raditya@upi.edu",
    nama: "Raditya Muhammad, S.T., M.T.",
    nipNim: "198907192016031002",
    role: "DOSEN",
    ssoRawRole: "Dosen",
  },
  mahasiswa: null,
  dosen: {
    id: "dosen-1",
    nip: "198907192016031002",
    namaBergelar: "Raditya Muhammad, S.T., M.T.",
    statusAktif: true,
  },
};

describe("replaceMatakuliahRubrik (Integration Test · Stub Prisma & RBAC)", () => {
  it("menolak perubahan rubrik jika dosen bukan pengampu mata kuliah tersebut (403)", async () => {
    prismaMock.mataKuliah.findUnique.mockResolvedValue({
      id: "mk-1",
      dosenPengampuId: "dosen-lain",
      komponenRubrik: [],
    });

    await expect(
      replaceMatakuliahRubrik(dosenContext, "mk-1", [
        {
          namaKomponen: "Kompetensi 1",
          deskripsiKomponen: "Deskripsi kompetensi 1",
          bobotPersen: 100,
        },
      ]),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("menolak perubahan rubrik jika sudah ada nilai mahasiswa yang dipublikasikan (409)", async () => {
    prismaMock.mataKuliah.findUnique.mockResolvedValue({
      id: "mk-1",
      dosenPengampuId: "dosen-1",
      komponenRubrik: [],
    });
    prismaMock.konversiMataKuliah.count.mockResolvedValue(2);

    await expect(
      replaceMatakuliahRubrik(dosenContext, "mk-1", [
        {
          namaKomponen: "Kompetensi 1",
          deskripsiKomponen: "Deskripsi kompetensi 1",
          bobotPersen: 100,
        },
      ]),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("menolak perubahan rubrik jika total bobot tidak tepat 100% (400)", async () => {
    prismaMock.mataKuliah.findUnique.mockResolvedValue({
      id: "mk-1",
      dosenPengampuId: "dosen-1",
      komponenRubrik: [],
    });
    prismaMock.konversiMataKuliah.count.mockResolvedValue(0);

    await expect(
      replaceMatakuliahRubrik(dosenContext, "mk-1", [
        {
          namaKomponen: "Kompetensi 1",
          deskripsiKomponen: "Deskripsi kompetensi 1",
          bobotPersen: 60,
        },
        {
          namaKomponen: "Kompetensi 2",
          deskripsiKomponen: "Deskripsi kompetensi 2",
          bobotPersen: 30,
        },
      ]),
    ).rejects.toMatchObject({ status: 400 });
  });
});
