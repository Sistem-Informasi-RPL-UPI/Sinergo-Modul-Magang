import {
  type BerkasAkhir,
  Prisma,
  StatusBerkasAkhir,
  StatusPendataan,
} from "@prisma/client";
import type {
  BerkasAkhirQueryInput,
  ParsedSubmitBerkasAkhir,
  ParsedUpdateBerkasAkhirDraft,
} from "@/features/berkas-akhirs/schemas/berkas-akhir.schema";
import type {
  BerkasAkhirDetailDto,
  BerkasAkhirPendataanContextDto,
  BerkasAkhirResponseDto,
  BerkasSlotItemDto,
} from "@/features/berkas-akhirs/types/berkas-akhir.type";
import type { ApiAuthContext } from "@/libs/api-auth";
import { prisma } from "@/libs/prisma";
import { deleteStoredFilesByUrls } from "@/libs/storage";
import { ApiHttpError } from "@/utils/api-error";

interface RawBerkasSnapshot {
  id: string | null;
  pendataanId: string;
  loaUrl: string | null;
  loaUploadedAt: Date | null;
  rubrikKonversiUrl: string | null;
  rubrikUploadedAt: Date | null;
  laporanAkhirUrl: string | null;
  laporanUploadedAt: Date | null;
  drafPksUrl: string | null;
  pksUploadedAt: Date | null;
  transkripInstansiUrl: string | null;
  transkripUploadedAt: Date | null;
  sertifikatUrl: string | null;
  sertifikatUploadedAt: Date | null;
  nilaiInstansi: number | null;
  statusBerkas: StatusBerkasAkhir;
  submittedAt: Date | null;
  updatedAt: Date | null;
}

function isPdfUrl(fileUrl: string): boolean {
  const cleanPath = fileUrl.split("?")[0]?.split("#")[0] ?? "";
  return cleanPath.toLowerCase().endsWith(".pdf");
}

function evaluateBerkasCompleteness(snapshot: {
  loaUrl: string | null;
  rubrikKonversiUrl: string | null;
  laporanAkhirUrl: string | null;
  drafPksUrl: string | null;
  transkripInstansiUrl: string | null;
  sertifikatUrl: string | null;
  nilaiInstansi: number | null;
  statusBerkas: StatusBerkasAkhir;
}): {
  jumlahTerunggah: number;
  wajibTerunggahCount: number;
  progresPersen: number;
  isReadyToSubmit: boolean;
  missingRequirements: string[];
} {
  const requiredChecks: ReadonlyArray<[string | null, string]> = [
    [snapshot.loaUrl, "01 Letter of Acceptance (PDF)"],
    [snapshot.rubrikKonversiUrl, "02 Rubrik Konversi MK (PDF)"],
    [snapshot.laporanAkhirUrl, "03 Laporan Akhir Magang (PDF)"],
    [snapshot.drafPksUrl, "04 Draf PKS Instansi (PDF)"],
    [snapshot.transkripInstansiUrl, "05 Transkrip Nilai Instansi (PDF)"],
  ];

  const missingRequirements: string[] = [];
  let wajibTerunggahCount = 0;

  for (const [url, label] of requiredChecks) {
    if (url && url.trim()) {
      wajibTerunggahCount += 1;
    } else {
      missingRequirements.push(label);
    }
  }

  const optionalCount =
    snapshot.sertifikatUrl && snapshot.sertifikatUrl.trim() ? 1 : 0;
  const jumlahTerunggah = wajibTerunggahCount + optionalCount;

  const progresPersen =
    snapshot.statusBerkas === StatusBerkasAkhir.LENGKAP_DIKIRIM
      ? 100
      : Math.round((jumlahTerunggah / 6) * 100);

  return {
    jumlahTerunggah,
    wajibTerunggahCount,
    progresPersen,
    isReadyToSubmit: missingRequirements.length === 0,
    missingRequirements,
  };
}

function mapBerkasAkhirDetailDto(
  snapshot: RawBerkasSnapshot,
  statusPendataan: StatusPendataan,
): BerkasAkhirDetailDto {
  const completeness = evaluateBerkasCompleteness(snapshot);

  const slots: BerkasSlotItemDto[] = [
    {
      key: "loa",
      nomorSlot: "01",
      label: "Letter of Acceptance",
      isRequired: true,
      fileUrl: snapshot.loaUrl,
      uploadedAt: snapshot.loaUploadedAt
        ? snapshot.loaUploadedAt.toISOString()
        : null,
    },
    {
      key: "rubrikKonversi",
      nomorSlot: "02",
      label: "Rubrik Konversi MK",
      isRequired: true,
      fileUrl: snapshot.rubrikKonversiUrl,
      uploadedAt: snapshot.rubrikUploadedAt
        ? snapshot.rubrikUploadedAt.toISOString()
        : null,
    },
    {
      key: "laporanAkhir",
      nomorSlot: "03",
      label: "Laporan Akhir Magang",
      isRequired: true,
      fileUrl: snapshot.laporanAkhirUrl,
      uploadedAt: snapshot.laporanUploadedAt
        ? snapshot.laporanUploadedAt.toISOString()
        : null,
    },
    {
      key: "drafPks",
      nomorSlot: "04",
      label: "Draf PKS Instansi",
      isRequired: true,
      fileUrl: snapshot.drafPksUrl,
      uploadedAt: snapshot.pksUploadedAt
        ? snapshot.pksUploadedAt.toISOString()
        : null,
    },
    {
      key: "transkripInstansi",
      nomorSlot: "05",
      label: "Transkrip Nilai Instansi",
      isRequired: true,
      fileUrl: snapshot.transkripInstansiUrl,
      uploadedAt: snapshot.transkripUploadedAt
        ? snapshot.transkripUploadedAt.toISOString()
        : null,
    },
    {
      key: "sertifikat",
      nomorSlot: "06",
      label: "Sertifikat Kegiatan",
      isRequired: false,
      fileUrl: snapshot.sertifikatUrl,
      uploadedAt: snapshot.sertifikatUploadedAt
        ? snapshot.sertifikatUploadedAt.toISOString()
        : null,
    },
  ];

  return {
    id: snapshot.id,
    pendataanId: snapshot.pendataanId,
    loaUrl: snapshot.loaUrl,
    loaUploadedAt: snapshot.loaUploadedAt
      ? snapshot.loaUploadedAt.toISOString()
      : null,
    rubrikKonversiUrl: snapshot.rubrikKonversiUrl,
    rubrikUploadedAt: snapshot.rubrikUploadedAt
      ? snapshot.rubrikUploadedAt.toISOString()
      : null,
    laporanAkhirUrl: snapshot.laporanAkhirUrl,
    laporanUploadedAt: snapshot.laporanUploadedAt
      ? snapshot.laporanUploadedAt.toISOString()
      : null,
    drafPksUrl: snapshot.drafPksUrl,
    pksUploadedAt: snapshot.pksUploadedAt
      ? snapshot.pksUploadedAt.toISOString()
      : null,
    transkripInstansiUrl: snapshot.transkripInstansiUrl,
    transkripUploadedAt: snapshot.transkripUploadedAt
      ? snapshot.transkripUploadedAt.toISOString()
      : null,
    sertifikatUrl: snapshot.sertifikatUrl,
    sertifikatUploadedAt: snapshot.sertifikatUploadedAt
      ? snapshot.sertifikatUploadedAt.toISOString()
      : null,
    slots,
    nilaiInstansi: snapshot.nilaiInstansi,
    jumlahTerunggah: completeness.jumlahTerunggah,
    wajibTerunggahCount: completeness.wajibTerunggahCount,
    progresPersen: completeness.progresPersen,
    statusBerkas: snapshot.statusBerkas,
    isEditable:
      statusPendataan === StatusPendataan.TERVERIFIKASI &&
      snapshot.statusBerkas === StatusBerkasAkhir.DRAF,
    isReadyToSubmit: completeness.isReadyToSubmit,
    missingRequirements: completeness.missingRequirements,
    submittedAt: snapshot.submittedAt
      ? snapshot.submittedAt.toISOString()
      : null,
    updatedAt: snapshot.updatedAt ? snapshot.updatedAt.toISOString() : null,
  };
}

function rowToSnapshot(row: BerkasAkhir): RawBerkasSnapshot {
  return {
    id: row.id,
    pendataanId: row.pendataanId,
    loaUrl: row.loaUrl,
    loaUploadedAt: row.loaUploadedAt,
    rubrikKonversiUrl: row.rubrikKonversiUrl,
    rubrikUploadedAt: row.rubrikUploadedAt,
    laporanAkhirUrl: row.laporanAkhirUrl,
    laporanUploadedAt: row.laporanUploadedAt,
    drafPksUrl: row.drafPksUrl,
    pksUploadedAt: row.pksUploadedAt,
    transkripInstansiUrl: row.transkripInstansiUrl,
    transkripUploadedAt: row.transkripUploadedAt,
    sertifikatUrl: row.sertifikatUrl,
    sertifikatUploadedAt: row.sertifikatUploadedAt,
    nilaiInstansi:
      row.nilaiInstansi !== null ? Number(row.nilaiInstansi) : null,
    statusBerkas: row.statusBerkas,
    submittedAt: row.submittedAt,
    updatedAt: row.updatedAt,
  };
}

function buildEmptySnapshot(
  pendataanId: string,
  prefillLoaPdfUrl: string | null,
  fallbackDate: Date | null,
): RawBerkasSnapshot {
  return {
    id: null,
    pendataanId,
    loaUrl: prefillLoaPdfUrl,
    loaUploadedAt: prefillLoaPdfUrl ? fallbackDate : null,
    rubrikKonversiUrl: null,
    rubrikUploadedAt: null,
    laporanAkhirUrl: null,
    laporanUploadedAt: null,
    drafPksUrl: null,
    pksUploadedAt: null,
    transkripInstansiUrl: null,
    transkripUploadedAt: null,
    sertifikatUrl: null,
    sertifikatUploadedAt: null,
    nilaiInstansi: null,
    statusBerkas: StatusBerkasAkhir.DRAF,
    submittedAt: null,
    updatedAt: null,
  };
}

async function resolveActiveMahasiswaVerifiedPendataan(mahasiswaId: string) {
  const activeSem = await prisma.periodeSemester.findFirst({
    where: { isAktif: true },
    orderBy: { kodeSemester: "desc" },
    select: { id: true },
  });

  if (!activeSem) {
    throw new ApiHttpError(
      400,
      "Periode semester aktif belum tersedia pada sistem.",
    );
  }

  const pendataan = await prisma.pendataanMagang.findUnique({
    where: {
      mahasiswaId_semesterId: {
        mahasiswaId,
        semesterId: activeSem.id,
      },
    },
    include: {
      mahasiswa: {
        include: {
          user: { select: { nama: true } },
        },
      },
      berkasAkhir: true,
    },
  });

  if (!pendataan || pendataan.statusPendataan !== StatusPendataan.TERVERIFIKASI) {
    throw new ApiHttpError(
      400,
      "Pengumpulan berkas akhir hanya dapat dilakukan setelah pengajuan pendataan magang diverifikasi.",
    );
  }

  return pendataan;
}

export async function getBerkasAkhirData(
  context: ApiAuthContext,
  query: BerkasAkhirQueryInput,
): Promise<BerkasAkhirResponseDto> {
  if (context.user.role === "MAHASISWA") {
    if (!context.mahasiswa) {
      throw new ApiHttpError(403, "Profil mahasiswa tidak ditemukan.");
    }

    if (query.pendataanId) {
      const targetById = await prisma.pendataanMagang.findUnique({
        where: { id: query.pendataanId },
        select: { id: true, mahasiswaId: true },
      });

      if (!targetById) {
        throw new ApiHttpError(404, "Data pendataan magang tidak ditemukan.");
      }

      if (targetById.mahasiswaId !== context.mahasiswa.id) {
        throw new ApiHttpError(
          403,
          "Anda tidak berwenang meninjau berkas akhir milik mahasiswa lain.",
        );
      }
    }

    let targetSemesterId = query.semesterId;
    if (!targetSemesterId && !query.pendataanId) {
      const activeSem = await prisma.periodeSemester.findFirst({
        where: { isAktif: true },
        orderBy: { kodeSemester: "desc" },
        select: { id: true },
      });
      targetSemesterId = activeSem?.id;
    }

    const ownPendataan = await prisma.pendataanMagang.findFirst({
      where: {
        mahasiswaId: context.mahasiswa.id,
        ...(query.pendataanId ? { id: query.pendataanId } : {}),
        ...(targetSemesterId ? { semesterId: targetSemesterId } : {}),
      },
      include: {
        mahasiswa: {
          include: {
            user: { select: { nama: true } },
          },
        },
        berkasAkhir: true,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!ownPendataan) {
      return {
        pendataan: null,
        berkasAkhir: null,
      };
    }

    const prefillLoa = isPdfUrl(ownPendataan.fileLoaAwalUrl)
      ? ownPendataan.fileLoaAwalUrl
      : null;

    let berkasRow = ownPendataan.berkasAkhir;
    if (
      !berkasRow &&
      ownPendataan.statusPendataan === StatusPendataan.TERVERIFIKASI &&
      prefillLoa
    ) {
      berkasRow = await prisma.berkasAkhir.create({
        data: {
          pendataanId: ownPendataan.id,
          loaUrl: prefillLoa,
          loaUploadedAt: ownPendataan.submittedAt ?? ownPendataan.createdAt,
          jumlahTerunggah: 1,
          progresPersen: 17,
          statusBerkas: StatusBerkasAkhir.DRAF,
        },
      });
    }

    const pendataanDto: BerkasAkhirPendataanContextDto = {
      id: ownPendataan.id,
      namaInstansi: ownPendataan.namaInstansi,
      posisi: ownPendataan.posisi,
      jenisProgram: ownPendataan.jenisProgram,
      statusPendataan: ownPendataan.statusPendataan,
      tanggalMulai: ownPendataan.tanggalMulai.toISOString().slice(0, 10),
      tanggalSelesai: ownPendataan.tanggalSelesai.toISOString().slice(0, 10),
      mahasiswa: {
        id: ownPendataan.mahasiswa.id,
        nim: ownPendataan.mahasiswa.nim,
        nama: ownPendataan.mahasiswa.user.nama,
        angkatan: ownPendataan.mahasiswa.angkatan,
      },
    };

    const snapshot = berkasRow
      ? rowToSnapshot(berkasRow)
      : buildEmptySnapshot(
          ownPendataan.id,
          prefillLoa,
          ownPendataan.submittedAt ?? ownPendataan.createdAt,
        );

    return {
      pendataan: pendataanDto,
      berkasAkhir: mapBerkasAkhirDetailDto(
        snapshot,
        ownPendataan.statusPendataan,
      ),
    };
  }

  if (!query.pendataanId) {
    throw new ApiHttpError(
      400,
      "Parameter pendataanId wajib disertakan untuk meninjau berkas akhir mahasiswa.",
    );
  }

  const targetPendataan = await prisma.pendataanMagang.findUnique({
    where: { id: query.pendataanId },
    include: {
      mahasiswa: {
        include: {
          user: { select: { nama: true } },
        },
      },
      berkasAkhir: true,
    },
  });

  if (!targetPendataan) {
    throw new ApiHttpError(404, "Data pendataan magang tidak ditemukan.");
  }

  if (context.user.role === "DOSEN") {
    if (!context.dosen) {
      throw new ApiHttpError(403, "Profil dosen tidak ditemukan.");
    }

    const isPembimbingOrKunjung =
      targetPendataan.dosenPembimbingId === context.dosen.id ||
      targetPendataan.dosenKunjungId === context.dosen.id;

    if (!isPembimbingOrKunjung) {
      const teachesCourse = await prisma.konversiMataKuliah.count({
        where: {
          pendataanId: targetPendataan.id,
          matakuliah: {
            dosenPengampuId: context.dosen.id,
          },
        },
      });

      if (teachesCourse === 0) {
        throw new ApiHttpError(
          403,
          "Anda tidak berwenang meninjau berkas akhir mahasiswa pada pendataan ini.",
        );
      }
    }
  }

  const pendataanDto: BerkasAkhirPendataanContextDto = {
    id: targetPendataan.id,
    namaInstansi: targetPendataan.namaInstansi,
    posisi: targetPendataan.posisi,
    jenisProgram: targetPendataan.jenisProgram,
    statusPendataan: targetPendataan.statusPendataan,
    tanggalMulai: targetPendataan.tanggalMulai.toISOString().slice(0, 10),
    tanggalSelesai: targetPendataan.tanggalSelesai.toISOString().slice(0, 10),
    mahasiswa: {
      id: targetPendataan.mahasiswa.id,
      nim: targetPendataan.mahasiswa.nim,
      nama: targetPendataan.mahasiswa.user.nama,
      angkatan: targetPendataan.mahasiswa.angkatan,
    },
  };

  const prefillLoa = isPdfUrl(targetPendataan.fileLoaAwalUrl)
    ? targetPendataan.fileLoaAwalUrl
    : null;

  const snapshot = targetPendataan.berkasAkhir
    ? rowToSnapshot(targetPendataan.berkasAkhir)
    : buildEmptySnapshot(
        targetPendataan.id,
        prefillLoa,
        targetPendataan.submittedAt ?? targetPendataan.createdAt,
      );

  return {
    pendataan: pendataanDto,
    berkasAkhir: mapBerkasAkhirDetailDto(
      snapshot,
      targetPendataan.statusPendataan,
    ),
  };
}

function mergeBerkasDraftFields(
  base: RawBerkasSnapshot,
  patch: ParsedUpdateBerkasAkhirDraft | ParsedSubmitBerkasAkhir,
  now: Date,
): RawBerkasSnapshot {
  const resolveUrlAndTime = (
    currentUrl: string | null,
    currentTime: Date | null,
    incomingUrl: string | null | undefined,
  ): [string | null, Date | null] => {
    if (incomingUrl === undefined) {
      return [currentUrl, currentTime];
    }
    if (incomingUrl === null) {
      return [null, null];
    }
    if (incomingUrl === currentUrl && currentTime) {
      return [currentUrl, currentTime];
    }
    return [incomingUrl, now];
  };

  const [loaUrl, loaUploadedAt] = resolveUrlAndTime(
    base.loaUrl,
    base.loaUploadedAt,
    patch.loaUrl,
  );
  const [rubrikKonversiUrl, rubrikUploadedAt] = resolveUrlAndTime(
    base.rubrikKonversiUrl,
    base.rubrikUploadedAt,
    patch.rubrikKonversiUrl,
  );
  const [laporanAkhirUrl, laporanUploadedAt] = resolveUrlAndTime(
    base.laporanAkhirUrl,
    base.laporanUploadedAt,
    patch.laporanAkhirUrl,
  );
  const [drafPksUrl, pksUploadedAt] = resolveUrlAndTime(
    base.drafPksUrl,
    base.pksUploadedAt,
    patch.drafPksUrl,
  );
  const [transkripInstansiUrl, transkripUploadedAt] = resolveUrlAndTime(
    base.transkripInstansiUrl,
    base.transkripUploadedAt,
    patch.transkripInstansiUrl,
  );
  const [sertifikatUrl, sertifikatUploadedAt] = resolveUrlAndTime(
    base.sertifikatUrl,
    base.sertifikatUploadedAt,
    patch.sertifikatUrl,
  );

  const nilaiInstansi =
    patch.nilaiInstansi !== undefined ? patch.nilaiInstansi : base.nilaiInstansi;

  return {
    ...base,
    loaUrl,
    loaUploadedAt,
    rubrikKonversiUrl,
    rubrikUploadedAt,
    laporanAkhirUrl,
    laporanUploadedAt,
    drafPksUrl,
    pksUploadedAt,
    transkripInstansiUrl,
    transkripUploadedAt,
    sertifikatUrl,
    sertifikatUploadedAt,
    nilaiInstansi,
  };
}

function collectReplacedBerkasUrls(
  previous: RawBerkasSnapshot,
  next: RawBerkasSnapshot,
  protectedLoaUrl: string | null,
): string[] {
  const pairs: Array<[string | null, string | null]> = [
    [previous.loaUrl, next.loaUrl],
    [previous.rubrikKonversiUrl, next.rubrikKonversiUrl],
    [previous.laporanAkhirUrl, next.laporanAkhirUrl],
    [previous.drafPksUrl, next.drafPksUrl],
    [previous.transkripInstansiUrl, next.transkripInstansiUrl],
    [previous.sertifikatUrl, next.sertifikatUrl],
  ];

  return pairs
    .filter(([oldUrl, newUrl]) => {
      if (!oldUrl || oldUrl === newUrl) {
        return false;
      }
      if (protectedLoaUrl && oldUrl === protectedLoaUrl) {
        return false;
      }
      return true;
    })
    .map(([oldUrl]) => oldUrl as string);
}

export async function saveMahasiswaBerkasAkhirDraft(
  context: ApiAuthContext,
  input: ParsedUpdateBerkasAkhirDraft,
): Promise<BerkasAkhirResponseDto> {
  if (!context.mahasiswa || !context.mahasiswa.statusAktif) {
    throw new ApiHttpError(
      403,
      "Hanya mahasiswa berstatus aktif yang dapat menyimpan berkas akhir.",
    );
  }

  const pendataan = await resolveActiveMahasiswaVerifiedPendataan(
    context.mahasiswa.id,
  );

  if (
    pendataan.berkasAkhir &&
    pendataan.berkasAkhir.statusBerkas === StatusBerkasAkhir.LENGKAP_DIKIRIM
  ) {
    throw new ApiHttpError(
      409,
      "Seluruh berkas akhir telah dikirimkan secara final sehingga terkunci dari pengeditan.",
    );
  }

  const now = new Date();
  const prefillLoa = isPdfUrl(pendataan.fileLoaAwalUrl)
    ? pendataan.fileLoaAwalUrl
    : null;

  const baseSnapshot = pendataan.berkasAkhir
    ? rowToSnapshot(pendataan.berkasAkhir)
    : buildEmptySnapshot(
        pendataan.id,
        prefillLoa,
        pendataan.submittedAt ?? pendataan.createdAt,
      );

  const merged = mergeBerkasDraftFields(baseSnapshot, input, now);
  const completeness = evaluateBerkasCompleteness({
    ...merged,
    statusBerkas: StatusBerkasAkhir.DRAF,
  });

  const decimalNilai =
    merged.nilaiInstansi !== null
      ? new Prisma.Decimal(merged.nilaiInstansi.toFixed(2))
      : null;

  const saved = await prisma.berkasAkhir.upsert({
    where: { pendataanId: pendataan.id },
    update: {
      loaUrl: merged.loaUrl,
      loaUploadedAt: merged.loaUploadedAt,
      rubrikKonversiUrl: merged.rubrikKonversiUrl,
      rubrikUploadedAt: merged.rubrikUploadedAt,
      laporanAkhirUrl: merged.laporanAkhirUrl,
      laporanUploadedAt: merged.laporanUploadedAt,
      drafPksUrl: merged.drafPksUrl,
      pksUploadedAt: merged.pksUploadedAt,
      transkripInstansiUrl: merged.transkripInstansiUrl,
      transkripUploadedAt: merged.transkripUploadedAt,
      sertifikatUrl: merged.sertifikatUrl,
      sertifikatUploadedAt: merged.sertifikatUploadedAt,
      nilaiInstansi: decimalNilai,
      jumlahTerunggah: completeness.jumlahTerunggah,
      progresPersen: completeness.progresPersen,
      statusBerkas: StatusBerkasAkhir.DRAF,
    },
    create: {
      pendataanId: pendataan.id,
      loaUrl: merged.loaUrl,
      loaUploadedAt: merged.loaUploadedAt,
      rubrikKonversiUrl: merged.rubrikKonversiUrl,
      rubrikUploadedAt: merged.rubrikUploadedAt,
      laporanAkhirUrl: merged.laporanAkhirUrl,
      laporanUploadedAt: merged.laporanUploadedAt,
      drafPksUrl: merged.drafPksUrl,
      pksUploadedAt: merged.pksUploadedAt,
      transkripInstansiUrl: merged.transkripInstansiUrl,
      transkripUploadedAt: merged.transkripUploadedAt,
      sertifikatUrl: merged.sertifikatUrl,
      sertifikatUploadedAt: merged.sertifikatUploadedAt,
      nilaiInstansi: decimalNilai,
      jumlahTerunggah: completeness.jumlahTerunggah,
      progresPersen: completeness.progresPersen,
      statusBerkas: StatusBerkasAkhir.DRAF,
    },
  });

  const replacedUrls = collectReplacedBerkasUrls(
    baseSnapshot,
    merged,
    pendataan.fileLoaAwalUrl,
  );
  if (replacedUrls.length > 0) {
    await deleteStoredFilesByUrls(replacedUrls);
  }

  return {
    pendataan: {
      id: pendataan.id,
      namaInstansi: pendataan.namaInstansi,
      posisi: pendataan.posisi,
      jenisProgram: pendataan.jenisProgram,
      statusPendataan: pendataan.statusPendataan,
      tanggalMulai: pendataan.tanggalMulai.toISOString().slice(0, 10),
      tanggalSelesai: pendataan.tanggalSelesai.toISOString().slice(0, 10),
      mahasiswa: {
        id: pendataan.mahasiswa.id,
        nim: pendataan.mahasiswa.nim,
        nama: pendataan.mahasiswa.user.nama,
        angkatan: pendataan.mahasiswa.angkatan,
      },
    },
    berkasAkhir: mapBerkasAkhirDetailDto(
      rowToSnapshot(saved),
      pendataan.statusPendataan,
    ),
  };
}

export async function submitMahasiswaBerkasAkhir(
  context: ApiAuthContext,
  input: ParsedSubmitBerkasAkhir,
): Promise<BerkasAkhirResponseDto> {
  if (!context.mahasiswa || !context.mahasiswa.statusAktif) {
    throw new ApiHttpError(
      403,
      "Hanya mahasiswa berstatus aktif yang dapat mengirimkan berkas akhir.",
    );
  }

  const pendataan = await resolveActiveMahasiswaVerifiedPendataan(
    context.mahasiswa.id,
  );

  const { saved, replacedUrls } = await prisma.$transaction(async (tx) => {
    const existing = await tx.berkasAkhir.findUnique({
      where: { pendataanId: pendataan.id },
    });

    if (
      existing &&
      existing.statusBerkas === StatusBerkasAkhir.LENGKAP_DIKIRIM
    ) {
      throw new ApiHttpError(
        409,
        "Seluruh berkas akhir Anda telah dikirimkan sebelumnya dan tidak dapat dikirim ulang.",
      );
    }

    const now = new Date();
    const prefillLoa = isPdfUrl(pendataan.fileLoaAwalUrl)
      ? pendataan.fileLoaAwalUrl
      : null;

    const baseSnapshot = existing
      ? rowToSnapshot(existing)
      : buildEmptySnapshot(
          pendataan.id,
          prefillLoa,
          pendataan.submittedAt ?? pendataan.createdAt,
        );

    const merged = mergeBerkasDraftFields(baseSnapshot, input, now);
    const completeness = evaluateBerkasCompleteness({
      ...merged,
      statusBerkas: StatusBerkasAkhir.DRAF,
    });

    if (!completeness.isReadyToSubmit) {
      throw new ApiHttpError(
        400,
        "Pengiriman ditolak karena masih terdapat berkas wajib (Slot 01 - 05) yang belum dilengkapi.",
        {
          missingRequirements: completeness.missingRequirements,
        },
      );
    }

    const decimalNilai =
      merged.nilaiInstansi !== null
        ? new Prisma.Decimal(merged.nilaiInstansi.toFixed(2))
        : null;

    const finalized = await tx.berkasAkhir.upsert({
      where: { pendataanId: pendataan.id },
      update: {
        loaUrl: merged.loaUrl,
        loaUploadedAt: merged.loaUploadedAt,
        rubrikKonversiUrl: merged.rubrikKonversiUrl,
        rubrikUploadedAt: merged.rubrikUploadedAt,
        laporanAkhirUrl: merged.laporanAkhirUrl,
        laporanUploadedAt: merged.laporanUploadedAt,
        drafPksUrl: merged.drafPksUrl,
        pksUploadedAt: merged.pksUploadedAt,
        transkripInstansiUrl: merged.transkripInstansiUrl,
        transkripUploadedAt: merged.transkripUploadedAt,
        sertifikatUrl: merged.sertifikatUrl,
        sertifikatUploadedAt: merged.sertifikatUploadedAt,
        nilaiInstansi: decimalNilai,
        jumlahTerunggah: completeness.jumlahTerunggah,
        progresPersen: 100,
        statusBerkas: StatusBerkasAkhir.LENGKAP_DIKIRIM,
        submittedAt: now,
      },
      create: {
        pendataanId: pendataan.id,
        loaUrl: merged.loaUrl,
        loaUploadedAt: merged.loaUploadedAt,
        rubrikKonversiUrl: merged.rubrikKonversiUrl,
        rubrikUploadedAt: merged.rubrikUploadedAt,
        laporanAkhirUrl: merged.laporanAkhirUrl,
        laporanUploadedAt: merged.laporanUploadedAt,
        drafPksUrl: merged.drafPksUrl,
        pksUploadedAt: merged.pksUploadedAt,
        transkripInstansiUrl: merged.transkripInstansiUrl,
        transkripUploadedAt: merged.transkripUploadedAt,
        sertifikatUrl: merged.sertifikatUrl,
        sertifikatUploadedAt: merged.sertifikatUploadedAt,
        nilaiInstansi: decimalNilai,
        jumlahTerunggah: completeness.jumlahTerunggah,
        progresPersen: 100,
        statusBerkas: StatusBerkasAkhir.LENGKAP_DIKIRIM,
        submittedAt: now,
      },
    });

    if (decimalNilai !== null) {
      await tx.konversiMataKuliah.updateMany({
        where: { pendataanId: pendataan.id },
        data: {
          nilaiInstansiRef: decimalNilai,
        },
      });
    }

    return {
      saved: finalized,
      replacedUrls: collectReplacedBerkasUrls(
        baseSnapshot,
        merged,
        pendataan.fileLoaAwalUrl,
      ),
    };
  });

  if (replacedUrls.length > 0) {
    await deleteStoredFilesByUrls(replacedUrls);
  }

  return {
    pendataan: {
      id: pendataan.id,
      namaInstansi: pendataan.namaInstansi,
      posisi: pendataan.posisi,
      jenisProgram: pendataan.jenisProgram,
      statusPendataan: pendataan.statusPendataan,
      tanggalMulai: pendataan.tanggalMulai.toISOString().slice(0, 10),
      tanggalSelesai: pendataan.tanggalSelesai.toISOString().slice(0, 10),
      mahasiswa: {
        id: pendataan.mahasiswa.id,
        nim: pendataan.mahasiswa.nim,
        nama: pendataan.mahasiswa.user.nama,
        angkatan: pendataan.mahasiswa.angkatan,
      },
    },
    berkasAkhir: mapBerkasAkhirDetailDto(
      rowToSnapshot(saved),
      pendataan.statusPendataan,
    ),
  };
}
