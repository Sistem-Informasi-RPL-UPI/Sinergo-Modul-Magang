import { Prisma, StatusPenilaianKonversi } from "@prisma/client";
import type { ApiAuthContext } from "@/libs/api-auth";
import { prisma } from "@/libs/prisma";
import { ApiHttpError } from "@/utils/api-error";

export interface RubrikKomponenItemInput {
  id?: string;
  namaKomponen: string;
  deskripsiKomponen: string;
  bobotPersen: number;
}

export interface MatakuliahRubrikResponseDto {
  matakuliah: {
    id: string;
    kodeMk: string;
    namaMk: string;
    sks: number;
  };
  hasPublishedGrades: boolean;
  items: Array<{
    id: string;
    namaKomponen: string;
    deskripsiKomponen: string;
    bobotPersen: number;
    urutan: number;
  }>;
}

export async function getMatakuliahRubrik(
  context: ApiAuthContext,
  matakuliahId: string,
): Promise<MatakuliahRubrikResponseDto> {
  if (!context.dosen) {
    throw new ApiHttpError(
      403,
      "Hanya akun Dosen Pengampu yang dapat mengelola rubrik mata kuliah.",
    );
  }

  const mk = await prisma.mataKuliah.findUnique({
    where: { id: matakuliahId },
    include: {
      komponenRubrik: {
        orderBy: { urutan: "asc" },
      },
    },
  });

  if (!mk) {
    throw new ApiHttpError(404, "Mata kuliah tidak ditemukan.");
  }

  if (mk.dosenPengampuId !== context.dosen.id) {
    throw new ApiHttpError(
      403,
      "Anda bukan Dosen Pengampu resmi untuk mata kuliah ini.",
    );
  }

  const publishedCount = await prisma.konversiMataKuliah.count({
    where: {
      matakuliahId: mk.id,
      statusPenilaian: StatusPenilaianKonversi.DIPUBLIKASIKAN,
    },
  });

  return {
    matakuliah: {
      id: mk.id,
      kodeMk: mk.kodeMk,
      namaMk: mk.namaMk,
      sks: mk.sks,
    },
    hasPublishedGrades: publishedCount > 0,
    items: mk.komponenRubrik.map((k) => ({
      id: k.id,
      namaKomponen: k.namaKomponen,
      deskripsiKomponen: k.deskripsiKomponen,
      bobotPersen: Number(k.bobotPersen),
      urutan: k.urutan,
    })),
  };
}

export async function replaceMatakuliahRubrik(
  context: ApiAuthContext,
  matakuliahId: string,
  items: RubrikKomponenItemInput[],
): Promise<MatakuliahRubrikResponseDto> {
  if (!context.dosen) {
    throw new ApiHttpError(
      403,
      "Hanya akun Dosen Pengampu yang dapat mengubah rubrik mata kuliah.",
    );
  }

  const mk = await prisma.mataKuliah.findUnique({
    where: { id: matakuliahId },
    include: {
      komponenRubrik: {
        select: { id: true },
      },
    },
  });

  if (!mk) {
    throw new ApiHttpError(404, "Mata kuliah tidak ditemukan.");
  }

  if (mk.dosenPengampuId !== context.dosen.id) {
    throw new ApiHttpError(
      403,
      "Anda bukan Dosen Pengampu resmi untuk mata kuliah ini.",
    );
  }

  const publishedCount = await prisma.konversiMataKuliah.count({
    where: {
      matakuliahId: mk.id,
      statusPenilaian: StatusPenilaianKonversi.DIPUBLIKASIKAN,
    },
  });

  if (publishedCount > 0) {
    throw new ApiHttpError(
      409,
      "Rubrik tidak dapat diubah karena sudah terdapat nilai mahasiswa yang dipublikasikan secara resmi pada mata kuliah ini.",
    );
  }

  const totalBobot = items.reduce((acc, item) => acc + item.bobotPersen, 0);
  if (Math.abs(totalBobot - 100) > 0.01) {
    throw new ApiHttpError(
      400,
      `Total bobot seluruh komponen rubrik harus tepat 100% (saat ini ${totalBobot.toFixed(2)}%).`,
    );
  }

  const existingIds = new Set(mk.komponenRubrik.map((k) => k.id));
  const keptIds = new Set<string>();
  const ops: Prisma.PrismaPromise<unknown>[] = [];

  items.forEach((item, index) => {
    const urutan = index + 1;
    const bobotDecimal = new Prisma.Decimal(item.bobotPersen.toFixed(2));
    if (item.id && existingIds.has(item.id)) {
      keptIds.add(item.id);
      ops.push(
        prisma.komponenRubrikMk.update({
          where: { id: item.id },
          data: {
            namaKomponen: item.namaKomponen.trim(),
            deskripsiKomponen: item.deskripsiKomponen.trim(),
            bobotPersen: bobotDecimal,
            urutan,
          },
        }),
      );
    } else {
      ops.push(
        prisma.komponenRubrikMk.create({
          data: {
            matakuliahId: mk.id,
            namaKomponen: item.namaKomponen.trim(),
            deskripsiKomponen: item.deskripsiKomponen.trim(),
            bobotPersen: bobotDecimal,
            urutan,
          },
        }),
      );
    }
  });

  const idsToDelete = [...existingIds].filter((id) => !keptIds.has(id));
  if (idsToDelete.length > 0) {
    ops.push(
      prisma.komponenRubrikMk.deleteMany({
        where: {
          id: { in: idsToDelete },
          matakuliahId: mk.id,
        },
      }),
    );
  }

  await prisma.$transaction(ops);

  return getMatakuliahRubrik(context, matakuliahId);
}
