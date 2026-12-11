import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  JenisDokumenSk,
  type Prisma,
  StatusPendataan,
  StatusPengesahanSk,
} from "@prisma/client";
import type {
  GenerateSkInput,
  ParsedPlotDosenKunjung,
  ParsedSksListQuery,
  ParsedUpsertDokumenSk,
} from "@/features/pendataans/schemas/sk.schema";
import { getPendataanDetailForManager } from "@/features/pendataans/services/pendataan.server";
import type { PendataanDetailDto } from "@/features/pendataans/types/pendataan.type";
import type {
  DokumenSkDetailDto,
  DokumenSksListResponseDto,
  GenerateSkResponseDto,
} from "@/features/pendataans/types/sk.type";
import type { ApiAuthContext } from "@/libs/api-auth";
import { prisma } from "@/libs/prisma";
import { deleteStoredFileByUrl, readStoredLocalFile } from "@/libs/storage";
import { ApiHttpError } from "@/utils/api-error";
import { resolveDosenPembimbing } from "@/utils/dosen-pembimbing";
import { buildOfficialSkPdfBuffer } from "@/utils/sk-pdf-builder";

const skDetailInclude = {
  generatedByUser: {
    select: {
      id: true,
      nama: true,
    },
  },
  disahkanKaprodi: {
    select: {
      id: true,
      nip: true,
      namaBergelar: true,
    },
  },
  pendataan: {
    include: {
      mahasiswa: {
        include: {
          user: {
            select: {
              nama: true,
            },
          },
        },
      },
      semester: true,
      dosenPembimbing: {
        select: {
          id: true,
          nip: true,
          namaBergelar: true,
        },
      },
      dosenKunjung: {
        select: {
          id: true,
          nip: true,
          namaBergelar: true,
        },
      },
      konversiMks: {
        include: {
          matakuliah: {
            select: {
              kodeMk: true,
              namaMk: true,
              dosenPengampuId: true,
            },
          },
        },
        orderBy: {
          matakuliah: {
            kodeMk: "asc" as const,
          },
        },
      },
    },
  },
} satisfies Prisma.DokumenSkInclude;

type DokumenSkWithRelations = Prisma.DokumenSkGetPayload<{
  include: typeof skDetailInclude;
}>;

function buildCanonicalSkDownloadUrl(skId: string): string {
  return `/api/sks/${skId}/unduh`;
}

function getJenisSkShortCode(jenisSk: JenisDokumenSk): string {
  switch (jenisSk) {
    case JenisDokumenSk.SK_PENUGASAN:
      return "TGS";
    case JenisDokumenSk.SK_PEMBIMBING:
      return "PBB";
    case JenisDokumenSk.SK_KUNJUNG_LAPANGAN:
      return "KNJ";
  }
}

function buildAutoNomorSk(
  jenisSk: JenisDokumenSk,
  nim: string,
  sequenceNumber: number,
): string {
  const year = new Date().getFullYear();
  const seq = String(sequenceNumber).padStart(3, "0");
  const code = getJenisSkShortCode(jenisSk);
  return `${seq}/${code}.${nim}/UN40.C10.RPL/PK.01.06/${year}`;
}

function mapDokumenSkDetailDto(row: DokumenSkWithRelations): DokumenSkDetailDto {
  const totalSksKonversi = row.pendataan.konversiMks.reduce(
    (sum, km) => sum + km.sksKonversi,
    0,
  );

  return {
    id: row.id,
    pendataanId: row.pendataanId,
    nomorSk: row.nomorSk,
    jenisSk: row.jenisSk,
    fileSkUrl: buildCanonicalSkDownloadUrl(row.id),
    statusPengesahan: row.statusPengesahan,
    tanggalDibuat: row.tanggalDibuat.toISOString(),
    tanggalDisahkan: row.tanggalDisahkan
      ? row.tanggalDisahkan.toISOString()
      : null,
    generatedBy: {
      id: row.generatedByUser.id,
      nama: row.generatedByUser.nama,
    },
    disahkanKaprodi: row.disahkanKaprodi,
    pendataan: {
      id: row.pendataan.id,
      namaInstansi: row.pendataan.namaInstansi,
      posisi: row.pendataan.posisi,
      jenisProgram: row.pendataan.jenisProgram,
      tanggalMulai: row.pendataan.tanggalMulai.toISOString().slice(0, 10),
      tanggalSelesai: row.pendataan.tanggalSelesai.toISOString().slice(0, 10),
      mahasiswa: {
        id: row.pendataan.mahasiswa.id,
        nim: row.pendataan.mahasiswa.nim,
        nama: row.pendataan.mahasiswa.user.nama,
        angkatan: row.pendataan.mahasiswa.angkatan,
      },
      semester: {
        id: row.pendataan.semester.id,
        kodeSemester: row.pendataan.semester.kodeSemester,
        namaSemester: row.pendataan.semester.namaSemester,
        jenisSemester: row.pendataan.semester.jenisSemester,
        isAktif: row.pendataan.semester.isAktif,
      },
      dosenPembimbing: resolveDosenPembimbing(row.pendataan),
      dosenKunjung: row.pendataan.dosenKunjung,
      totalSksKonversi,
    },
  };
}

export async function plotDosenKunjungForPendataan(
  pendataanId: string,
  input: ParsedPlotDosenKunjung,
): Promise<PendataanDetailDto> {
  const existing = await prisma.pendataanMagang.findUnique({
    where: { id: pendataanId },
    include: {
      dokumenSks: {
        where: {
          jenisSk: JenisDokumenSk.SK_KUNJUNG_LAPANGAN,
          statusPengesahan: StatusPengesahanSk.DISAHKAN,
        },
        select: { id: true },
      },
    },
  });

  if (!existing) {
    throw new ApiHttpError(404, "Data pendataan magang tidak ditemukan.");
  }

  if (existing.statusPendataan === StatusPendataan.DRAF) {
    throw new ApiHttpError(
      400,
      "Penetapan Pembimbing Lapangan (Dosen Kunjung) hanya dapat dilakukan pada pendataan yang telah dikirimkan oleh mahasiswa.",
    );
  }

  if (existing.dokumenSks.length > 0) {
    throw new ApiHttpError(
      409,
      "Pembimbing Lapangan tidak dapat diubah karena SK Kunjung Lapangan telah disahkan oleh Kaprodi.",
    );
  }

  if (input.dosenKunjungId) {
    const dosen = await prisma.dosen.findUnique({
      where: { id: input.dosenKunjungId },
      select: { id: true, statusAktif: true },
    });

    if (!dosen || !dosen.statusAktif) {
      throw new ApiHttpError(
        400,
        "Dosen Kunjung yang dipilih tidak ditemukan atau berstatus tidak aktif.",
      );
    }
  }

  await prisma.pendataanMagang.update({
    where: { id: pendataanId },
    data: {
      dosenKunjungId: input.dosenKunjungId,
    },
  });

  return getPendataanDetailForManager(pendataanId);
}

export async function listDokumenSks(
  context: ApiAuthContext,
  query: ParsedSksListQuery,
): Promise<DokumenSksListResponseDto> {
  const isManager =
    context.user.role === "ADMIN" || context.user.role === "KAPRODI";

  const roleConstraint: Prisma.DokumenSkWhereInput = isManager
    ? {}
    : context.user.role === "MAHASISWA" && context.mahasiswa
      ? {
          statusPengesahan: StatusPengesahanSk.DISAHKAN,
          pendataan: {
            mahasiswaId: context.mahasiswa.id,
          },
        }
      : context.dosen
        ? {
            statusPengesahan: StatusPengesahanSk.DISAHKAN,
            pendataan: {
              OR: [
                { dosenPembimbingId: context.dosen.id },
                { dosenKunjungId: context.dosen.id },
                {
                  konversiMks: {
                    some: { matakuliah: { dosenPengampuId: context.dosen.id } },
                  },
                },
              ],
            },
          }
        : { id: "__no_access__" };

  const pendataanFilters: Prisma.PendataanMagangWhereInput = {
    ...(query.semesterId ? { semesterId: query.semesterId } : {}),
    ...(query.q
      ? {
          OR: [
            { namaInstansi: { contains: query.q } },
            {
              mahasiswa: {
                OR: [
                  { nim: { contains: query.q } },
                  { user: { nama: { contains: query.q } } },
                ],
              },
            },
          ],
        }
      : {}),
  };

  const where: Prisma.DokumenSkWhereInput = {
    AND: [
      roleConstraint,
      {
        ...(query.pendataanId ? { pendataanId: query.pendataanId } : {}),
        ...(query.jenisSk ? { jenisSk: query.jenisSk } : {}),
        ...(isManager && query.statusPengesahan
          ? { statusPengesahan: query.statusPengesahan }
          : {}),
        ...(Object.keys(pendataanFilters).length > 0
          ? { pendataan: pendataanFilters }
          : {}),
      },
    ],
  };

  const skip = (query.page - 1) * query.limit;

  const [rows, totalItems] = await Promise.all([
    prisma.dokumenSk.findMany({
      where,
      skip,
      take: query.limit,
      include: skDetailInclude,
      orderBy: [{ tanggalDibuat: "desc" }],
    }),
    prisma.dokumenSk.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));

  return {
    items: rows.map(mapDokumenSkDetailDto),
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages,
    },
  };
}

export async function generateDrafDokumenSks(
  context: ApiAuthContext,
  input: GenerateSkInput,
): Promise<GenerateSkResponseDto> {
  if (input.batchSemester === true) {
    const semester = input.semesterId
      ? await prisma.periodeSemester.findUnique({
          where: { id: input.semesterId },
        })
      : await prisma.periodeSemester.findFirst({
          where: { isAktif: true },
          orderBy: { kodeSemester: "desc" },
        });

    if (!semester) {
      throw new ApiHttpError(
        404,
        "Periode semester yang diminta tidak ditemukan.",
      );
    }

    const batchResult = await prisma.$transaction(async (tx) => {
      const verifiedPendataans = await tx.pendataanMagang.findMany({
        where: {
          semesterId: semester.id,
          statusPendataan: StatusPendataan.TERVERIFIKASI,
        },
        include: {
          mahasiswa: {
            select: { nim: true },
          },
          dokumenSks: true,
        },
        orderBy: { createdAt: "asc" },
      });

      let currentCount = await tx.dokumenSk.count();
      const now = new Date();
      const createdIds: string[] = [];

      for (const pendataan of verifiedPendataans) {
        const existingJenisSet = new Set(
          pendataan.dokumenSks.map((sk) => sk.jenisSk),
        );
        const targetJenisList: JenisDokumenSk[] = input.jenisSks ?? [
          JenisDokumenSk.SK_PENUGASAN,
          JenisDokumenSk.SK_PEMBIMBING,
          ...(pendataan.dosenKunjungId
            ? [JenisDokumenSk.SK_KUNJUNG_LAPANGAN]
            : []),
        ];

        for (const jenisSk of targetJenisList) {
          if (existingJenisSet.has(jenisSk)) {
            continue;
          }
          if (
            jenisSk === JenisDokumenSk.SK_KUNJUNG_LAPANGAN &&
            !pendataan.dosenKunjungId
          ) {
            continue;
          }

          currentCount += 1;
          const nomorSk = buildAutoNomorSk(
            jenisSk,
            pendataan.mahasiswa.nim,
            currentCount,
          );

          const created = await tx.dokumenSk.create({
            data: {
              pendataanId: pendataan.id,
              generatedByUserId: context.user.id,
              nomorSk,
              jenisSk,
              fileSkUrl: "/api/sks/pending/unduh",
              statusPengesahan: StatusPengesahanSk.DRAF_MENUNGGU,
              tanggalDibuat: now,
            },
          });

          await tx.dokumenSk.update({
            where: { id: created.id },
            data: { fileSkUrl: buildCanonicalSkDownloadUrl(created.id) },
          });

          createdIds.push(created.id);
        }
      }

      return {
        processedPendataanCount: verifiedPendataans.length,
        createdIds,
      };
    });

    const batchRows =
      batchResult.createdIds.length > 0
        ? await prisma.dokumenSk.findMany({
            where: { id: { in: batchResult.createdIds } },
            include: skDetailInclude,
            orderBy: { tanggalDibuat: "asc" },
          })
        : [];

    return {
      mode: "BATCH_SEMESTER",
      pendataanId: null,
      semesterId: semester.id,
      processedPendataanCount: batchResult.processedPendataanCount,
      generatedCount: batchRows.length,
      items: batchRows.map(mapDokumenSkDetailDto),
    };
  }

  const singleTransaction = await prisma.$transaction(async (tx) => {
    const pendataan = await tx.pendataanMagang.findUnique({
      where: { id: input.pendataanId },
      include: {
        mahasiswa: {
          select: { nim: true },
        },
        dokumenSks: true,
      },
    });

    if (!pendataan) {
      throw new ApiHttpError(404, "Data pendataan magang tidak ditemukan.");
    }

    if (pendataan.statusPendataan !== StatusPendataan.TERVERIFIKASI) {
      throw new ApiHttpError(
        400,
        "Otomatisasi generasi draf SK hanya dapat dijalankan pada pendataan berstatus terverifikasi.",
      );
    }

    if (
      input.jenisSks.includes(JenisDokumenSk.SK_KUNJUNG_LAPANGAN) &&
      !pendataan.dosenKunjungId
    ) {
      throw new ApiHttpError(
        400,
        "Pembimbing Lapangan (Dosen Kunjung) wajib ditetapkan terlebih dahulu sebelum men-generate SK Kunjung Lapangan.",
      );
    }

    const existingMap = new Map(
      pendataan.dokumenSks.map((sk) => [sk.jenisSk, sk]),
    );

    for (const jenisSk of input.jenisSks) {
      const existingSk = existingMap.get(jenisSk);
      if (existingSk?.statusPengesahan === StatusPengesahanSk.DISAHKAN) {
        throw new ApiHttpError(
          409,
          `Dokumen ${jenisSk} untuk mahasiswa ini telah disahkan oleh Kaprodi dan terkunci permanen.`,
        );
      }
    }

    let currentCount = await tx.dokumenSk.count();
    const now = new Date();
    const ids: string[] = [];

    for (const jenisSk of input.jenisSks) {
      currentCount += 1;
      const customNomor =
        input.nomorSkMap?.[jenisSk] ??
        (input.jenisSks.length === 1 ? input.nomorSk : undefined);

      const nomorSk =
        customNomor ??
        buildAutoNomorSk(jenisSk, pendataan.mahasiswa.nim, currentCount);

      const upserted = await tx.dokumenSk.upsert({
        where: {
          pendataanId_jenisSk: {
            pendataanId: pendataan.id,
            jenisSk,
          },
        },
        update: {
          generatedByUserId: context.user.id,
          disahkanKaprodiId: null,
          nomorSk,
          statusPengesahan: StatusPengesahanSk.DRAF_MENUNGGU,
          tanggalDibuat: now,
          tanggalDisahkan: null,
        },
        create: {
          pendataanId: pendataan.id,
          generatedByUserId: context.user.id,
          nomorSk,
          jenisSk,
          fileSkUrl: "/api/sks/pending/unduh",
          statusPengesahan: StatusPengesahanSk.DRAF_MENUNGGU,
          tanggalDibuat: now,
        },
      });

      const canonicalUrl = buildCanonicalSkDownloadUrl(upserted.id);
      if (upserted.fileSkUrl !== canonicalUrl) {
        await tx.dokumenSk.update({
          where: { id: upserted.id },
          data: { fileSkUrl: canonicalUrl },
        });
      }

      ids.push(upserted.id);
    }

    return {
      semesterId: pendataan.semesterId,
      ids,
    };
  });

  const rows = await prisma.dokumenSk.findMany({
    where: { id: { in: singleTransaction.ids } },
    include: skDetailInclude,
    orderBy: { tanggalDibuat: "asc" },
  });

  return {
    mode: "SINGLE",
    pendataanId: input.pendataanId,
    semesterId: singleTransaction.semesterId,
    processedPendataanCount: 1,
    generatedCount: rows.length,
    items: rows.map(mapDokumenSkDetailDto),
  };
}

export async function upsertDokumenSkFromKampus(
  context: ApiAuthContext,
  input: ParsedUpsertDokumenSk,
): Promise<DokumenSkDetailDto> {
  if (context.user.role !== "ADMIN" && context.user.role !== "KAPRODI") {
    throw new ApiHttpError(
      403,
      "Hanya Admin Prodi dan Kaprodi yang berwenang mencatat dokumen SK kampus.",
    );
  }

  const { savedId, previousFileSkUrl } = await prisma.$transaction(async (tx) => {
    const pendataan = await tx.pendataanMagang.findUnique({
      where: { id: input.pendataanId },
      select: {
        id: true,
        statusPendataan: true,
      },
    });

    if (!pendataan) {
      throw new ApiHttpError(404, "Data pendataan mahasiswa tidak ditemukan.");
    }

    if (pendataan.statusPendataan !== StatusPendataan.TERVERIFIKASI) {
      throw new ApiHttpError(
        400,
        "Dokumen SK hanya dapat dicatat untuk mahasiswa dengan pendataan berstatus Terverifikasi.",
      );
    }

    const existingSk = await tx.dokumenSk.findUnique({
      where: {
        pendataanId_jenisSk: {
          pendataanId: input.pendataanId,
          jenisSk: input.jenisSk,
        },
      },
      select: {
        fileSkUrl: true,
      },
    });

    const now = new Date();
    const upserted = await tx.dokumenSk.upsert({
      where: {
        pendataanId_jenisSk: {
          pendataanId: input.pendataanId,
          jenisSk: input.jenisSk,
        },
      },
      update: {
        generatedByUserId: context.user.id,
        disahkanKaprodiId: null,
        nomorSk: input.nomorSk,
        fileSkUrl: input.fileSkUrl,
        statusPengesahan: StatusPengesahanSk.DRAF_MENUNGGU,
        tanggalDibuat: now,
        tanggalDisahkan: null,
      },
      create: {
        pendataanId: input.pendataanId,
        generatedByUserId: context.user.id,
        nomorSk: input.nomorSk,
        jenisSk: input.jenisSk,
        fileSkUrl: input.fileSkUrl,
        statusPengesahan: StatusPengesahanSk.DRAF_MENUNGGU,
        tanggalDibuat: now,
      },
    });

    return {
      savedId: upserted.id,
      previousFileSkUrl: existingSk?.fileSkUrl ?? null,
    };
  });

  if (previousFileSkUrl && previousFileSkUrl !== input.fileSkUrl) {
    await deleteStoredFileByUrl(previousFileSkUrl);
  }

  const savedRow = await prisma.dokumenSk.findUniqueOrThrow({
    where: { id: savedId },
    include: skDetailInclude,
  });

  return mapDokumenSkDetailDto(savedRow);
}

export async function sahkanDokumenSkByKaprodi(
  context: ApiAuthContext,
  skId: string,
): Promise<DokumenSkDetailDto> {
  if (context.user.role !== "KAPRODI" || !context.dosen) {
    throw new ApiHttpError(
      403,
      "Hanya Ketua Program Studi (Kaprodi) yang berwenang mengesahkan Surat Keputusan secara resmi.",
    );
  }

  const kaprodiDosenId = context.dosen.id;

  await prisma.$transaction(async (tx) => {
    const existing = await tx.dokumenSk.findUnique({
      where: { id: skId },
      include: {
        pendataan: {
          select: {
            statusPendataan: true,
          },
        },
      },
    });

    if (!existing) {
      throw new ApiHttpError(404, "Dokumen SK tidak ditemukan.");
    }

    if (existing.statusPengesahan === StatusPengesahanSk.DISAHKAN) {
      throw new ApiHttpError(
        409,
        "Dokumen SK ini telah disahkan sebelumnya.",
      );
    }

    if (existing.pendataan.statusPendataan !== StatusPendataan.TERVERIFIKASI) {
      throw new ApiHttpError(
        400,
        "Dokumen SK tidak dapat disahkan karena pendataan mahasiswa belum berstatus terverifikasi.",
      );
    }

    await tx.dokumenSk.update({
      where: { id: skId },
      data: {
        statusPengesahan: StatusPengesahanSk.DISAHKAN,
        disahkanKaprodiId: kaprodiDosenId,
        tanggalDisahkan: new Date(),
      },
    });
  });

  const updated = await prisma.dokumenSk.findUniqueOrThrow({
    where: { id: skId },
    include: skDetailInclude,
  });

  return mapDokumenSkDetailDto(updated);
}

export async function getAuthorizedSkPdf(
  context: ApiAuthContext,
  skId: string,
): Promise<{
  pdfBuffer: Buffer;
  fileName: string;
}> {
  const row = await prisma.dokumenSk.findUnique({
    where: { id: skId },
    include: skDetailInclude,
  });

  if (!row) {
    throw new ApiHttpError(404, "Dokumen SK tidak ditemukan.");
  }

  const isManager =
    context.user.role === "ADMIN" || context.user.role === "KAPRODI";

  if (!isManager) {
    if (row.statusPengesahan !== StatusPengesahanSk.DISAHKAN) {
      throw new ApiHttpError(
        403,
        "Dokumen SK ini masih berupa draf dan belum disahkan oleh Ketua Program Studi.",
      );
    }

    if (context.user.role === "MAHASISWA") {
      if (
        !context.mahasiswa ||
        row.pendataan.mahasiswaId !== context.mahasiswa.id
      ) {
        throw new ApiHttpError(
          403,
          "Anda tidak berwenang mengakses dokumen SK milik mahasiswa lain.",
        );
      }
    } else if (context.user.role === "DOSEN") {
      const isAssignedDosen =
        Boolean(context.dosen) &&
        (row.pendataan.dosenPembimbingId === context.dosen?.id ||
          row.pendataan.dosenKunjungId === context.dosen?.id ||
          row.pendataan.konversiMks.some(
            (km) => km.matakuliah.dosenPengampuId === context.dosen?.id,
          ));

      if (!isAssignedDosen) {
        throw new ApiHttpError(
          403,
          "Anda tidak berwenang mengakses Surat Keputusan pada pendataan mahasiswa ini.",
        );
      }
    }
  }

  const prefix =
    row.statusPengesahan === StatusPengesahanSk.DISAHKAN ? "RESMI" : "DRAF";
  const fileName = `${prefix}_${row.jenisSk}_${row.pendataan.mahasiswa.nim}.pdf`;

  const uploadedMatch =
    /^\/api\/uploads\/dokumen-sk\/([0-9a-f-]{36}\.pdf)$/i.exec(row.fileSkUrl);
  if (uploadedMatch?.[1]) {
    const stored = await readStoredLocalFile({
      rawCategory: "dokumen-sk",
      rawFilename: uploadedMatch[1],
    });
    return {
      pdfBuffer: stored.buffer,
      fileName,
    };
  }

  if (row.fileSkUrl.startsWith("/samples/")) {
    const safeSampleName = path.basename(row.fileSkUrl);
    if (/^[a-z0-9._-]+\.pdf$/i.test(safeSampleName)) {
      const samplePath = path.join(
        process.cwd(),
        "public",
        "samples",
        safeSampleName,
      );
      try {
        const pdfBuffer = await readFile(samplePath);
        return {
          pdfBuffer,
          fileName,
        };
      } catch {
        throw new ApiHttpError(404, "Berkas PDF sampel SK tidak ditemukan.");
      }
    }
  }

  if (/^https?:\/\//i.test(row.fileSkUrl)) {
    const response = await fetch(row.fileSkUrl, { cache: "no-store" });
    if (!response.ok) {
      throw new ApiHttpError(
        404,
        "Berkas PDF SK dari tautan kampus tidak dapat diakses.",
      );
    }
    const arrayBuf = await response.arrayBuffer();
    return {
      pdfBuffer: Buffer.from(arrayBuf),
      fileName,
    };
  }

  const pdfBuffer = buildOfficialSkPdfBuffer({
    nomorSk: row.nomorSk,
    jenisSk: row.jenisSk,
    statusPengesahan: row.statusPengesahan,
    tanggalDibuat: row.tanggalDibuat,
    tanggalDisahkan: row.tanggalDisahkan,
    mahasiswa: {
      nama: row.pendataan.mahasiswa.user.nama,
      nim: row.pendataan.mahasiswa.nim,
      prodi: row.pendataan.mahasiswa.prodi,
      angkatan: row.pendataan.mahasiswa.angkatan,
    },
    semester: {
      namaSemester: row.pendataan.semester.namaSemester,
      kodeSemester: row.pendataan.semester.kodeSemester,
    },
    pendataan: {
      namaInstansi: row.pendataan.namaInstansi,
      alamatInstansi: row.pendataan.alamatInstansi,
      posisi: row.pendataan.posisi,
      jenisProgram: row.pendataan.jenisProgram,
      tanggalMulai: row.pendataan.tanggalMulai,
      tanggalSelesai: row.pendataan.tanggalSelesai,
    },
    dosenPembimbing: {
      namaBergelar: resolveDosenPembimbing(row.pendataan).namaBergelar,
      nip: resolveDosenPembimbing(row.pendataan).nip,
    },
    dosenKunjung: row.pendataan.dosenKunjung
      ? {
          namaBergelar: row.pendataan.dosenKunjung.namaBergelar,
          nip: row.pendataan.dosenKunjung.nip,
        }
      : null,
    kaprodiPengesah: row.disahkanKaprodi
      ? {
          namaBergelar: row.disahkanKaprodi.namaBergelar,
          nip: row.disahkanKaprodi.nip,
        }
      : null,
    konversiMks: row.pendataan.konversiMks.map((km) => ({
      kodeMk: km.matakuliah.kodeMk,
      namaMk: km.matakuliah.namaMk,
      sks: km.sksKonversi,
    })),
  });

  return {
    pdfBuffer,
    fileName,
  };
}
