import {
  Prisma,
  StatusPendataan,
  StatusPenilaianKonversi,
  StatusValidasiLogbook,
} from "@prisma/client";
import type {
  HasilKonversiQueryInput,
  ParsedPenilaiansListQuery,
  ParsedUpsertPenilaianRubrik,
} from "@/features/penilaians/schemas/penilaian.schema";
import type {
  HasilKonversiItemDto,
  HasilKonversiResponseDto,
  PenilaianEvaluationDetailDto,
  PenilaiansListResponseDto,
} from "@/features/penilaians/types/penilaian.type";
import type { ApiAuthContext } from "@/libs/api-auth";
import { prisma } from "@/libs/prisma";
import type { GradeLetterType } from "@/types";
import { ApiHttpError } from "@/utils/api-error";
import { resolveDosenPembimbing } from "@/utils/dosen-pembimbing";
import {
  convertScoreToLetterGrade,
  evaluateRubricConversion,
} from "@/utils/grade-converter";

function roundTwoDecimals(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function asGradeLetterOrNull(raw: string | null): GradeLetterType | null {
  if (!raw) {
    return null;
  }
  const valid: ReadonlySet<string> = new Set([
    "A",
    "A-",
    "B+",
    "B",
    "B-",
    "C+",
    "C",
    "D",
    "E",
  ]);
  return valid.has(raw) ? (raw as GradeLetterType) : null;
}

export async function listPenilaianApplicants(
  context: ApiAuthContext,
  query: ParsedPenilaiansListQuery,
): Promise<PenilaiansListResponseDto> {
  if (!context.dosen) {
    throw new ApiHttpError(
      403,
      "Hanya akun Dosen Pengampu yang memiliki ruang kerja penilaian konversi.",
    );
  }

  const semester = query.semesterId
    ? await prisma.periodeSemester.findUnique({
        where: { id: query.semesterId },
      })
    : await prisma.periodeSemester.findFirst({
        where: { isAktif: true },
        orderBy: { kodeSemester: "desc" },
      });

  if (query.semesterId && !semester) {
    throw new ApiHttpError(
      404,
      "Periode semester yang diminta tidak ditemukan.",
    );
  }

  const daftarMkDiampu = await prisma.mataKuliah.findMany({
    where: {
      dosenPengampuId: context.dosen.id,
      isKonversiMbkm: true,
    },
    select: {
      id: true,
      kodeMk: true,
      namaMk: true,
      sks: true,
    },
    orderBy: { kodeMk: "asc" },
  });

  if (query.matakuliahId) {
    const ownedMatch = daftarMkDiampu.find(
      (mk) => mk.id === query.matakuliahId,
    );
    if (!ownedMatch) {
      const mkExists = await prisma.mataKuliah.findUnique({
        where: { id: query.matakuliahId },
        select: { id: true },
      });
      if (!mkExists) {
        throw new ApiHttpError(404, "Mata kuliah konversi tidak ditemukan.");
      }
      throw new ApiHttpError(
        403,
        "Anda bukan Dosen Pengampu yang berwenang menilai mata kuliah ini.",
      );
    }
  }

  const mkAktif = query.matakuliahId
    ? (daftarMkDiampu.find((mk) => mk.id === query.matakuliahId) ?? null)
    : (daftarMkDiampu[0] ?? null);

  const semesterDto = semester
    ? {
        id: semester.id,
        kodeSemester: semester.kodeSemester,
        namaSemester: semester.namaSemester,
        jenisSemester: semester.jenisSemester,
        isAktif: semester.isAktif,
      }
    : null;

  if (query.startDate && query.endDate && query.startDate > query.endDate) {
    throw new ApiHttpError(
      400,
      "Tanggal mulai rentang tidak boleh lebih besar dari tanggal selesai.",
    );
  }

  if (!mkAktif || !semester) {
    return {
      daftarMkDiampu,
      mkAktif,
      semester: semesterDto,
      stats: {
        pengajuanMahasiswa: 0,
        belumDinilai: 0,
        drafPenilaian: 0,
        nilaiDipublikasikan: 0,
      },
      availableAngkatans: [],
      items: [],
      pagination: {
        page: query.page,
        limit: query.limit,
        totalItems: 0,
        totalPages: 1,
      },
    };
  }

  const baseCourseWhere: Prisma.KonversiMataKuliahWhereInput = {
    matakuliahId: mkAktif.id,
    pendataan: {
      semesterId: semester.id,
      statusPendataan: StatusPendataan.TERVERIFIKASI,
    },
  };

  const pendataanDateFilters: Prisma.PendataanMagangWhereInput[] = [];
  if (query.startDate) {
    const startBound = new Date(`${query.startDate}T00:00:00.000Z`);
    pendataanDateFilters.push({ tanggalSelesai: { gte: startBound } });
  }
  if (query.endDate) {
    const endBound = new Date(`${query.endDate}T23:59:59.999Z`);
    pendataanDateFilters.push({ tanggalMulai: { lte: endBound } });
  }

  const filteredWhere: Prisma.KonversiMataKuliahWhereInput = {
    matakuliahId: mkAktif.id,
    ...(query.status ? { statusPenilaian: query.status } : {}),
    pendataan: {
      semesterId: semester.id,
      statusPendataan: StatusPendataan.TERVERIFIKASI,
      ...(query.angkatan
        ? { mahasiswa: { angkatan: query.angkatan } }
        : {}),
      ...(pendataanDateFilters.length > 0
        ? { AND: pendataanDateFilters }
        : {}),
      ...(query.q
        ? {
            OR: [
              { namaInstansi: { contains: query.q } },
              { posisi: { contains: query.q } },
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
    },
  };

  const skip = (query.page - 1) * query.limit;

  const [rows, totalItems, statusGroups, angkatanRows] = await Promise.all([
    prisma.konversiMataKuliah.findMany({
      where: filteredWhere,
      skip,
      take: query.limit,
      include: {
        pendataan: {
          include: {
            mahasiswa: {
              include: {
                user: { select: { nama: true } },
              },
            },
            berkasAkhir: {
              select: {
                statusBerkas: true,
                progresPersen: true,
                nilaiInstansi: true,
                loaUrl: true,
                rubrikKonversiUrl: true,
                laporanAkhirUrl: true,
                drafPksUrl: true,
                transkripInstansiUrl: true,
                presentasiUrl: true,
              },
            },
            logbooks: {
              select: {
                statusValidasi: true,
              },
            },
          },
        },
      },
      orderBy: [{ createdAt: "desc" }],
    }),
    prisma.konversiMataKuliah.count({ where: filteredWhere }),
    prisma.konversiMataKuliah.groupBy({
      by: ["statusPenilaian"],
      where: baseCourseWhere,
      _count: { id: true },
    }),
    prisma.konversiMataKuliah.findMany({
      where: baseCourseWhere,
      select: {
        pendataan: {
          select: {
            mahasiswa: {
              select: { angkatan: true },
            },
          },
        },
      },
    }),
  ]);

  const availableAngkatans = Array.from(
    new Set(angkatanRows.map((item) => item.pendataan.mahasiswa.angkatan)),
  ).sort((a, b) => b - a);

  let belumDinilai = 0;
  let drafPenilaian = 0;
  let nilaiDipublikasikan = 0;

  for (const grp of statusGroups) {
    if (grp.statusPenilaian === StatusPenilaianKonversi.BELUM_DINILAI) {
      belumDinilai = grp._count.id;
    } else if (grp.statusPenilaian === StatusPenilaianKonversi.DRAF) {
      drafPenilaian = grp._count.id;
    } else if (grp.statusPenilaian === StatusPenilaianKonversi.DIPUBLIKASIKAN) {
      nilaiDipublikasikan = grp._count.id;
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));

  return {
    daftarMkDiampu,
    mkAktif,
    semester: semesterDto,
    stats: {
      pengajuanMahasiswa: belumDinilai + drafPenilaian + nilaiDipublikasikan,
      belumDinilai,
      drafPenilaian,
      nilaiDipublikasikan,
    },
    availableAngkatans,
    items: rows.map((row) => {
      const fallbackNilaiInstansi =
        row.nilaiInstansiRef !== null
          ? Number(row.nilaiInstansiRef)
          : row.pendataan.berkasAkhir?.nilaiInstansi !== null &&
              row.pendataan.berkasAkhir?.nilaiInstansi !== undefined
            ? Number(row.pendataan.berkasAkhir.nilaiInstansi)
            : null;

      const berkas = row.pendataan.berkasAkhir;
      const berkasWajibCount = berkas
        ? [
            berkas.loaUrl,
            berkas.rubrikKonversiUrl,
            berkas.laporanAkhirUrl,
            berkas.drafPksUrl,
            berkas.transkripInstansiUrl,
            berkas.presentasiUrl,
          ].filter((u) => Boolean(u && u.trim())).length
        : 0;
      const logbookTotal = row.pendataan.logbooks.length;
      const logbookMenungguCount = row.pendataan.logbooks.filter(
        (lb) => lb.statusValidasi === StatusValidasiLogbook.MENUNGGU_VALIDASI,
      ).length;

      return {
        konversiId: row.id,
        pendataanId: row.pendataanId,
        mahasiswa: {
          id: row.pendataan.mahasiswa.id,
          nim: row.pendataan.mahasiswa.nim,
          nama: row.pendataan.mahasiswa.user.nama,
          prodi: row.pendataan.mahasiswa.prodi,
          angkatan: row.pendataan.mahasiswa.angkatan,
        },
        namaInstansi: row.pendataan.namaInstansi,
        posisi: row.pendataan.posisi,
        jenisProgram: row.pendataan.jenisProgram,
        tingkatKesesuaian: row.tingkatKesesuaian,
        sksKonversi: row.sksKonversi,
        statusBerkasAkhir: row.pendataan.berkasAkhir?.statusBerkas ?? null,
        progresBerkasPersen: row.pendataan.berkasAkhir?.progresPersen ?? 0,
        berkasWajibCount,
        logbookTotal,
        logbookMenungguCount,
        nilaiInstansiRef: fallbackNilaiInstansi,
        nilaiDosen: row.nilaiDosen !== null ? Number(row.nilaiDosen) : null,
        nilaiAkhir: row.nilaiAkhir !== null ? Number(row.nilaiAkhir) : null,
        nilaiHuruf: asGradeLetterOrNull(row.nilaiHuruf),
        statusPenilaian: row.statusPenilaian,
        publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
      };
    }),
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages,
    },
  };
}

export async function getPenilaianEvaluationDetail(
  context: ApiAuthContext,
  konversiId: string,
): Promise<PenilaianEvaluationDetailDto> {
  const row = await prisma.konversiMataKuliah.findUnique({
    where: { id: konversiId },
    include: {
      matakuliah: {
        include: {
          dosenPengampu: {
            select: {
              id: true,
              nip: true,
              namaBergelar: true,
            },
          },
          komponenRubrik: {
            orderBy: { urutan: "asc" },
          },
        },
      },
      nilaiRubriks: true,
      pendataan: {
        include: {
          mahasiswa: {
            include: {
              user: {
                select: {
                  nama: true,
                  email: true,
                },
              },
            },
          },
          dosenPembimbing: {
            select: {
              id: true,
              nip: true,
              namaBergelar: true,
            },
          },
          berkasAkhir: true,
          logbooks: {
            orderBy: [{ mingguKe: "desc" }, { tanggal: "desc" }],
          },
          dokumenSks: {
            orderBy: { createdAt: "desc" },
          },
        },
      },
    },
  });

  if (!row) {
    throw new ApiHttpError(
      404,
      "Data pengajuan konversi mata kuliah tidak ditemukan.",
    );
  }

  const isCourseLecturer = Boolean(
    context.dosen && row.matakuliah.dosenPengampuId === context.dosen.id,
  );
  const isStructuralManager =
    context.user.role === "ADMIN" || context.user.role === "KAPRODI";

  if (!isCourseLecturer && !isStructuralManager) {
    throw new ApiHttpError(
      403,
      "Hanya Dosen Pengampu mata kuliah terkait yang berwenang mengakses halaman evaluasi ini.",
    );
  }

  const skorMap = new Map(
    row.nilaiRubriks.map((nr) => [nr.komponenRubrikId, Number(nr.skor)]),
  );

  const rubrikItems = row.matakuliah.komponenRubrik.map((komponen) => {
    const bobotPersen = Number(komponen.bobotPersen);
    const skor = skorMap.get(komponen.id) ?? null;
    const skorTertimbang =
      skor !== null ? roundTwoDecimals((skor * bobotPersen) / 100) : null;

    return {
      komponenRubrikId: komponen.id,
      urutan: komponen.urutan,
      namaKomponen: komponen.namaKomponen,
      deskripsiKomponen: komponen.deskripsiKomponen,
      bobotPersen,
      skor,
      skorTertimbang,
    };
  });

  let tervalidasi = 0;
  let menungguValidasi = 0;
  let perluRevisi = 0;
  for (const lb of row.pendataan.logbooks) {
    if (lb.statusValidasi === StatusValidasiLogbook.TERVALIDASI) {
      tervalidasi += 1;
    } else if (lb.statusValidasi === StatusValidasiLogbook.MENUNGGU_VALIDASI) {
      menungguValidasi += 1;
    } else if (lb.statusValidasi === StatusValidasiLogbook.PERLU_REVISI) {
      perluRevisi += 1;
    }
  }

  const berkas = row.pendataan.berkasAkhir;
  const wajibTerunggahCount = berkas
    ? [
        berkas.loaUrl,
        berkas.rubrikKonversiUrl,
        berkas.laporanAkhirUrl,
        berkas.drafPksUrl,
        berkas.transkripInstansiUrl,
        berkas.presentasiUrl,
      ].filter((u) => Boolean(u && u.trim())).length
    : 0;
  const effectiveNilaiInstansi =
    row.nilaiInstansiRef !== null
      ? Number(row.nilaiInstansiRef)
      : berkas?.nilaiInstansi !== null && berkas?.nilaiInstansi !== undefined
        ? Number(berkas.nilaiInstansi)
        : null;

  const nilaiAkhirNum =
    row.nilaiAkhir !== null ? Number(row.nilaiAkhir) : null;
  const bobotMutu =
    nilaiAkhirNum !== null
      ? convertScoreToLetterGrade(nilaiAkhirNum).bobotMutu
      : null;

  const isLocked = row.statusPenilaian === StatusPenilaianKonversi.DIPUBLIKASIKAN;
  const canEvaluate =
    isCourseLecturer &&
    row.pendataan.statusPendataan === StatusPendataan.TERVERIFIKASI &&
    !isLocked;
  const canUnpublish =
    isLocked &&
    (isCourseLecturer || isStructuralManager) &&
    row.pendataan.statusPendataan === StatusPendataan.TERVERIFIKASI;

  return {
    konversiId: row.id,
    pendataanId: row.pendataanId,
    canEvaluate,
    canUnpublish,
    isLocked,
    matakuliah: {
      id: row.matakuliah.id,
      kodeMk: row.matakuliah.kodeMk,
      namaMk: row.matakuliah.namaMk,
      sks: row.matakuliah.sks,
      dosenPengampu: row.matakuliah.dosenPengampu,
    },
    mahasiswa: {
      id: row.pendataan.mahasiswa.id,
      nim: row.pendataan.mahasiswa.nim,
      nama: row.pendataan.mahasiswa.user.nama,
      email: row.pendataan.mahasiswa.user.email,
      prodi: row.pendataan.mahasiswa.prodi,
      angkatan: row.pendataan.mahasiswa.angkatan,
    },
    pendataan: {
      id: row.pendataan.id,
      namaInstansi: row.pendataan.namaInstansi,
      alamatInstansi: row.pendataan.alamatInstansi,
      posisi: row.pendataan.posisi,
      pembimbingLapangan: row.pendataan.pembimbingLapangan,
      jenisProgram: row.pendataan.jenisProgram,
      modeKegiatan: row.pendataan.modeKegiatan,
      tanggalMulai: row.pendataan.tanggalMulai.toISOString().slice(0, 10),
      tanggalSelesai: row.pendataan.tanggalSelesai.toISOString().slice(0, 10),
      statusPendataan: row.pendataan.statusPendataan,
      dosenPembimbing: resolveDosenPembimbing(row.pendataan),
    },
    dokumenSks: row.pendataan.dokumenSks.map((sk) => ({
      id: sk.id,
      nomorSk: sk.nomorSk,
      jenisSk: sk.jenisSk,
      statusPengesahan: sk.statusPengesahan,
      fileSkUrl: `/api/sks/${sk.id}/unduh`,
      tanggalDisahkan: sk.tanggalDisahkan
        ? sk.tanggalDisahkan.toISOString()
        : null,
    })),
    buktiPendukung: {
      logbookSummary: {
        totalEntri: row.pendataan.logbooks.length,
        tervalidasi,
        menungguValidasi,
        perluRevisi,
        items: row.pendataan.logbooks.map((lb) => ({
          id: lb.id,
          mingguKe: lb.mingguKe,
          tanggal: lb.tanggal.toISOString().slice(0, 10),
          jenisCatatan: lb.jenisCatatan,
          deskripsiKegiatan: lb.deskripsiKegiatan,
          fotoBuktiUrl: lb.fotoBuktiUrl,
          namaFileBukti: lb.namaFileBukti,
          statusValidasi: lb.statusValidasi,
          catatanPembimbing: lb.catatanPembimbing,
        })),
      },
      berkasAkhir: berkas
        ? {
            statusBerkas: berkas.statusBerkas,
            progresPersen: berkas.progresPersen,
            jumlahTerunggah: berkas.jumlahTerunggah,
            wajibTerunggahCount,
            nilaiInstansi:
              berkas.nilaiInstansi !== null
                ? Number(berkas.nilaiInstansi)
                : null,
            loaUrl: berkas.loaUrl,
            rubrikKonversiUrl: berkas.rubrikKonversiUrl,
            laporanAkhirUrl: berkas.laporanAkhirUrl,
            drafPksUrl: berkas.drafPksUrl,
            transkripInstansiUrl: berkas.transkripInstansiUrl,
            presentasiUrl: berkas.presentasiUrl,
            sertifikatUrl: berkas.sertifikatUrl,
            submittedAt: berkas.submittedAt
              ? berkas.submittedAt.toISOString()
              : null,
          }
        : null,
      rubrikKonversiPdfUrl: berkas?.rubrikKonversiUrl ?? null,
    },
    evaluasi: {
      tingkatKesesuaian: row.tingkatKesesuaian,
      sksKonversi: row.sksKonversi,
      nilaiInstansiRef: effectiveNilaiInstansi,
      nilaiDosen: row.nilaiDosen !== null ? Number(row.nilaiDosen) : null,
      nilaiAkhir: nilaiAkhirNum,
      nilaiHuruf: asGradeLetterOrNull(row.nilaiHuruf),
      bobotMutu,
      catatanDosenPengampu: row.catatanDosenPengampu,
      statusPenilaian: row.statusPenilaian,
      publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
      rubrikItems,
    },
  };
}

export async function saveOrPublishPenilaianRubrik(
  context: ApiAuthContext,
  konversiId: string,
  input: ParsedUpsertPenilaianRubrik,
  mode: "DRAFT" | "PUBLISH",
): Promise<PenilaianEvaluationDetailDto> {
  if (!context.dosen) {
    throw new ApiHttpError(
      403,
      "Hanya Dosen Pengampu mata kuliah yang berwenang mengisi nilai konversi.",
    );
  }

  const currentDosenId = context.dosen.id;

  const existing = await prisma.konversiMataKuliah.findUnique({
    where: { id: konversiId },
    include: {
      matakuliah: {
        include: {
          komponenRubrik: {
            orderBy: { urutan: "asc" },
          },
        },
      },
      pendataan: {
        select: {
          statusPendataan: true,
          berkasAkhir: {
            select: { nilaiInstansi: true },
          },
        },
      },
    },
  });

  if (!existing) {
    throw new ApiHttpError(
      404,
      "Data pengajuan konversi mata kuliah tidak ditemukan.",
    );
  }

  if (existing.matakuliah.dosenPengampuId !== currentDosenId) {
    throw new ApiHttpError(
      403,
      "Hanya Dosen Pengampu resmi mata kuliah ini yang berwenang menyimpan atau mempublikasikan nilai konversi.",
    );
  }

  if (existing.pendataan.statusPendataan !== StatusPendataan.TERVERIFIKASI) {
    throw new ApiHttpError(
      400,
      "Penilaian konversi hanya dapat dilakukan pada pendataan mahasiswa yang telah terverifikasi.",
    );
  }

  if (existing.statusPenilaian === StatusPenilaianKonversi.DIPUBLIKASIKAN) {
    throw new ApiHttpError(
      409,
      "Nilai konversi mata kuliah ini telah dipublikasikan secara resmi dan terkunci permanen.",
    );
  }

  const masterKomponens = existing.matakuliah.komponenRubrik;
  if (masterKomponens.length === 0) {
    throw new ApiHttpError(
      400,
      "Komponen rubrik capaian pembelajaran untuk mata kuliah ini belum tersedia.",
    );
  }

  const masterMap = new Map(
    masterKomponens.map((k) => [k.id, Number(k.bobotPersen)]),
  );

  for (const item of input.nilaiRubriks) {
    if (!masterMap.has(item.komponenRubrikId)) {
      throw new ApiHttpError(
        400,
        "Terdapat ID komponen rubrik yang bukan milik mata kuliah ini.",
      );
    }
  }

  if (input.nilaiRubriks.length !== masterKomponens.length) {
    throw new ApiHttpError(
      400,
      `Seluruh ${masterKomponens.length} komponen rubrik mata kuliah wajib diisi skornya (0 - 100).`,
    );
  }

  const gradeCalc = evaluateRubricConversion(
    input.nilaiRubriks.map((item) => ({
      skor: item.skor,
      bobotPersen: masterMap.get(item.komponenRubrikId) ?? 0,
    })),
  );

  const syncedNilaiInstansiRef =
    existing.nilaiInstansiRef ??
    existing.pendataan.berkasAkhir?.nilaiInstansi ??
    null;

  await prisma.$transaction([
    ...input.nilaiRubriks.map((item) =>
      prisma.nilaiRubrikMahasiswa.upsert({
        where: {
          konversiMkId_komponenRubrikId: {
            konversiMkId: existing.id,
            komponenRubrikId: item.komponenRubrikId,
          },
        },
        update: {
          skor: new Prisma.Decimal(item.skor.toFixed(2)),
        },
        create: {
          konversiMkId: existing.id,
          komponenRubrikId: item.komponenRubrikId,
          skor: new Prisma.Decimal(item.skor.toFixed(2)),
        },
      }),
    ),
    prisma.konversiMataKuliah.update({
      where: { id: existing.id },
      data: {
        dosenPenilaiId: currentDosenId,
        nilaiInstansiRef: syncedNilaiInstansiRef,
        nilaiDosen: new Prisma.Decimal(gradeCalc.nilaiDosen.toFixed(2)),
        nilaiAkhir: new Prisma.Decimal(gradeCalc.nilaiAkhir.toFixed(2)),
        nilaiHuruf: gradeCalc.nilaiHuruf,
        ...(input.catatanDosenPengampu !== undefined
          ? { catatanDosenPengampu: input.catatanDosenPengampu }
          : {}),
        statusPenilaian:
          mode === "PUBLISH"
            ? StatusPenilaianKonversi.DIPUBLIKASIKAN
            : StatusPenilaianKonversi.DRAF,
        publishedAt: mode === "PUBLISH" ? new Date() : null,
      },
    }),
  ]);

  return getPenilaianEvaluationDetail(context, konversiId);
}

export async function unpublishPenilaianKonversi(
  context: ApiAuthContext,
  konversiId: string,
): Promise<PenilaianEvaluationDetailDto> {
  const existing = await prisma.konversiMataKuliah.findUnique({
    where: { id: konversiId },
    include: {
      matakuliah: {
        select: {
          dosenPengampuId: true,
        },
      },
      pendataan: {
        select: {
          statusPendataan: true,
        },
      },
    },
  });

  if (!existing) {
    throw new ApiHttpError(
      404,
      "Data pengajuan konversi mata kuliah tidak ditemukan.",
    );
  }

  const isCourseLecturer = Boolean(
    context.dosen && existing.matakuliah.dosenPengampuId === context.dosen.id,
  );
  const isStructuralManager =
    context.user.role === "ADMIN" || context.user.role === "KAPRODI";

  if (!isCourseLecturer && !isStructuralManager) {
    throw new ApiHttpError(
      403,
      "Hanya Dosen Pengampu mata kuliah terkait, Kaprodi, atau Admin yang berwenang membatalkan publikasi nilai.",
    );
  }

  if (existing.pendataan.statusPendataan !== StatusPendataan.TERVERIFIKASI) {
    throw new ApiHttpError(
      400,
      "Pembatalan publikasi hanya berlaku pada pendataan mahasiswa yang telah terverifikasi.",
    );
  }

  if (existing.statusPenilaian !== StatusPenilaianKonversi.DIPUBLIKASIKAN) {
    throw new ApiHttpError(
      409,
      "Nilai konversi mata kuliah ini belum dipublikasikan.",
    );
  }

  await prisma.konversiMataKuliah.update({
    where: { id: existing.id },
    data: {
      statusPenilaian: StatusPenilaianKonversi.DRAF,
      publishedAt: null,
    },
  });

  return getPenilaianEvaluationDetail(context, konversiId);
}

export async function getHasilKonversiData(
  context: ApiAuthContext,
  query: HasilKonversiQueryInput,
): Promise<HasilKonversiResponseDto> {
  let targetPendataanId = query.pendataanId;

  if (context.user.role === "MAHASISWA") {
    if (!context.mahasiswa) {
      throw new ApiHttpError(403, "Profil mahasiswa tidak ditemukan.");
    }

    if (targetPendataanId) {
      const checkOwn = await prisma.pendataanMagang.findUnique({
        where: { id: targetPendataanId },
        select: { id: true, mahasiswaId: true },
      });

      if (!checkOwn) {
        throw new ApiHttpError(404, "Data pendataan magang tidak ditemukan.");
      }
      if (checkOwn.mahasiswaId !== context.mahasiswa.id) {
        throw new ApiHttpError(
          403,
          "Anda tidak berwenang melihat hasil konversi milik mahasiswa lain.",
        );
      }
    } else {
      let targetSemesterId = query.semesterId;
      if (!targetSemesterId) {
        const activeSem = await prisma.periodeSemester.findFirst({
          where: { isAktif: true },
          orderBy: { kodeSemester: "desc" },
          select: { id: true },
        });
        targetSemesterId = activeSem?.id;
      }

      const ownRow = await prisma.pendataanMagang.findFirst({
        where: {
          mahasiswaId: context.mahasiswa.id,
          ...(targetSemesterId ? { semesterId: targetSemesterId } : {}),
        },
        select: { id: true },
        orderBy: { createdAt: "desc" },
      });

      if (!ownRow) {
        return {
          pendataan: null,
          summary: {
            totalMkKonversi: 0,
            totalSksDiajukan: 0,
            mkDipublikasikan: 0,
            totalSksTerpublikasi: 0,
            indeksPrestasiKonversi: null,
          },
          items: [],
        };
      }
      targetPendataanId = ownRow.id;
    }
  } else if (!targetPendataanId) {
    throw new ApiHttpError(
      400,
      "Parameter pendataanId wajib disertakan untuk melihat rekap nilai konversi mahasiswa.",
    );
  }

  const pendataan = await prisma.pendataanMagang.findUnique({
    where: { id: targetPendataanId },
    include: {
      semester: {
        select: {
          id: true,
          kodeSemester: true,
          namaSemester: true,
        },
      },
      mahasiswa: {
        include: {
          user: { select: { nama: true } },
        },
      },
      berkasAkhir: {
        select: { nilaiInstansi: true },
      },
      konversiMks: {
        include: {
          matakuliah: {
            include: {
              dosenPengampu: {
                select: {
                  id: true,
                  nip: true,
                  namaBergelar: true,
                },
              },
            },
          },
        },
        orderBy: {
          matakuliah: {
            kodeMk: "asc",
          },
        },
      },
    },
  });

  if (!pendataan) {
    throw new ApiHttpError(404, "Data pendataan magang tidak ditemukan.");
  }

  if (context.user.role === "DOSEN") {
    if (!context.dosen) {
      throw new ApiHttpError(403, "Profil dosen tidak ditemukan.");
    }
    const isRelatedDosen =
      pendataan.dosenPembimbingId === context.dosen.id ||
      pendataan.dosenKunjungId === context.dosen.id ||
      pendataan.konversiMks.some(
        (km) => km.matakuliah.dosenPengampuId === context.dosen?.id,
      );

    if (!isRelatedDosen) {
      throw new ApiHttpError(
        403,
        "Anda tidak berwenang melihat hasil konversi mata kuliah mahasiswa ini.",
      );
    }
  }

  const isStructuralManager =
    context.user.role === "ADMIN" || context.user.role === "KAPRODI";

  let totalSksDiajukan = 0;
  let mkDipublikasikan = 0;
  let totalSksTerpublikasi = 0;
  let totalMutuTertimbang = 0;

  const items: HasilKonversiItemDto[] = pendataan.konversiMks.map((km) => {
    totalSksDiajukan += km.sksKonversi;

    const isPublished =
      km.statusPenilaian === StatusPenilaianKonversi.DIPUBLIKASIKAN;
    const isOwnCourseDosen = Boolean(
      context.dosen && km.matakuliah.dosenPengampuId === context.dosen.id,
    );

    // Samarkan nilai DRAF dari akun Mahasiswa dan Dosen yang bukan pengampu MK tersebut.
    const canSeeUnpublishedScore = isPublished || isStructuralManager || isOwnCourseDosen;

    const rawNilaiAkhir =
      canSeeUnpublishedScore && km.nilaiAkhir !== null
        ? Number(km.nilaiAkhir)
        : null;
    const bobotMutu =
      rawNilaiAkhir !== null
        ? convertScoreToLetterGrade(rawNilaiAkhir).bobotMutu
        : null;

    if (isPublished && rawNilaiAkhir !== null && bobotMutu !== null) {
      mkDipublikasikan += 1;
      totalSksTerpublikasi += km.sksKonversi;
      totalMutuTertimbang += bobotMutu * km.sksKonversi;
    }

    const fallbackInstansi =
      km.nilaiInstansiRef !== null
        ? Number(km.nilaiInstansiRef)
        : pendataan.berkasAkhir?.nilaiInstansi !== null &&
            pendataan.berkasAkhir?.nilaiInstansi !== undefined
          ? Number(pendataan.berkasAkhir.nilaiInstansi)
          : null;

    return {
      konversiId: km.id,
      matakuliahId: km.matakuliahId,
      kodeMk: km.matakuliah.kodeMk,
      namaMk: km.matakuliah.namaMk,
      sksKonversi: km.sksKonversi,
      tingkatKesesuaian: km.tingkatKesesuaian,
      dosenPengampu: km.matakuliah.dosenPengampu,
      statusPenilaian: km.statusPenilaian,
      nilaiInstansiRef: fallbackInstansi,
      nilaiDosen:
        canSeeUnpublishedScore && km.nilaiDosen !== null
          ? Number(km.nilaiDosen)
          : null,
      nilaiAkhir: rawNilaiAkhir,
      nilaiHuruf: canSeeUnpublishedScore
        ? asGradeLetterOrNull(km.nilaiHuruf)
        : null,
      bobotMutu,
      catatanDosenPengampu: canSeeUnpublishedScore
        ? km.catatanDosenPengampu
        : null,
      publishedAt:
        isPublished && km.publishedAt ? km.publishedAt.toISOString() : null,
    };
  });

  const indeksPrestasiKonversi =
    totalSksTerpublikasi > 0
      ? roundTwoDecimals(totalMutuTertimbang / totalSksTerpublikasi)
      : null;

  return {
    pendataan: {
      id: pendataan.id,
      namaInstansi: pendataan.namaInstansi,
      posisi: pendataan.posisi,
      jenisProgram: pendataan.jenisProgram,
      statusPendataan: pendataan.statusPendataan,
      semester: pendataan.semester,
      mahasiswa: {
        id: pendataan.mahasiswa.id,
        nim: pendataan.mahasiswa.nim,
        nama: pendataan.mahasiswa.user.nama,
        angkatan: pendataan.mahasiswa.angkatan,
      },
    },
    summary: {
      totalMkKonversi: items.length,
      totalSksDiajukan,
      mkDipublikasikan,
      totalSksTerpublikasi,
      indeksPrestasiKonversi,
    },
    items,
  };
}
