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
import {
  deleteStoredFilesByUrls,
  saveGeneratedFileBuffer,
} from "@/libs/storage";
import { ApiHttpError } from "@/utils/api-error";
import { resolveDosenPembimbing } from "@/utils/dosen-pembimbing";
import {
  buildLogbookPdfBuffer,
  buildLogbookPdfFileName,
} from "@/utils/logbook-pdf-builder";
import { buildBerkasSubjectFileName } from "@/utils/berkas-subject-name";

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
  presentasiUrl: string | null;
  presentasiUploadedAt: Date | null;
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
  presentasiUrl: string | null;
  sertifikatUrl: string | null;
  nilaiInstansi: number | null;
  statusBerkas: StatusBerkasAkhir;
}): {
  jumlahTerunggah: number;
  wajibTerunggahCount: number;
  totalWajibCount: number;
  progresPersen: number;
  isReadyToSubmit: boolean;
  missingRequirements: string[];
} {
  const requiredChecks: ReadonlyArray<[string | null, string]> = [
    [snapshot.loaUrl, "01 Letter of Acceptance / LoA (PDF)"],
    [snapshot.rubrikKonversiUrl, "02 Logbook Kegiatan Weekly/Biweekly (PDF)"],
    [snapshot.laporanAkhirUrl, "03 Laporan Kegiatan MBKM (PDF)"],
    [snapshot.drafPksUrl, "04 Draft PKS (DOCX/PDF)"],
    [snapshot.transkripInstansiUrl, "05 Transkrip Nilai dari Instansi (PDF)"],
    [snapshot.presentasiUrl, "06 Rekaman Presentasi Aplikasi/Kegiatan (MP4)"],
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
  const totalWajibCount = requiredChecks.length;

  const progresPersen =
    snapshot.statusBerkas === StatusBerkasAkhir.LENGKAP_DIKIRIM
      ? 100
      : Math.round((jumlahTerunggah / 7) * 100);

  return {
    jumlahTerunggah,
    wajibTerunggahCount,
    totalWajibCount,
    progresPersen,
    isReadyToSubmit: missingRequirements.length === 0,
    missingRequirements,
  };
}

function mapBerkasAkhirDetailDto(
  snapshot: RawBerkasSnapshot,
  statusPendataan: StatusPendataan,
  subjectContext: {
    namaMahasiswa: string;
    namaInstansi: string;
  },
): BerkasAkhirDetailDto {
  const completeness = evaluateBerkasCompleteness(snapshot);

  const slots: BerkasSlotItemDto[] = [
    {
      key: "loa",
      nomorSlot: "01",
      label: "Letter of Acceptance (LoA)",
      subjectFileFormat: "LoA_Nama Mhs.pdf",
      acceptedFormats: "PDF",
      isRequired: true,
      fileUrl: snapshot.loaUrl,
      displayFileName: buildBerkasSubjectFileName({
        slotKey: "loa",
        ...subjectContext,
        fileUrl: snapshot.loaUrl,
      }),
      uploadedAt: snapshot.loaUploadedAt
        ? snapshot.loaUploadedAt.toISOString()
        : null,
    },
    {
      key: "logbook",
      nomorSlot: "02",
      label: "Logbook Kegiatan Weekly/Biweekly",
      subjectFileFormat: "Logbook_Nama Mhs.pdf",
      acceptedFormats: "PDF",
      helperNote:
        "Bisa diunggah manual atau diekspor/sinkron otomatis dari fitur Logbook.",
      isRequired: true,
      fileUrl: snapshot.rubrikKonversiUrl,
      displayFileName: buildBerkasSubjectFileName({
        slotKey: "logbook",
        ...subjectContext,
        fileUrl: snapshot.rubrikKonversiUrl,
      }),
      uploadedAt: snapshot.rubrikUploadedAt
        ? snapshot.rubrikUploadedAt.toISOString()
        : null,
    },
    {
      key: "laporanMbkm",
      nomorSlot: "03",
      label: "Laporan Kegiatan MBKM",
      subjectFileFormat: "Laporan_MBKM_Nama Mhs.pdf",
      acceptedFormats: "PDF",
      isRequired: true,
      fileUrl: snapshot.laporanAkhirUrl,
      displayFileName: buildBerkasSubjectFileName({
        slotKey: "laporanMbkm",
        ...subjectContext,
        fileUrl: snapshot.laporanAkhirUrl,
      }),
      uploadedAt: snapshot.laporanUploadedAt
        ? snapshot.laporanUploadedAt.toISOString()
        : null,
    },
    {
      key: "drafPks",
      nomorSlot: "04",
      label: "Draft PKS",
      subjectFileFormat: "PKS_NamaPerusahaan.docx/pdf",
      acceptedFormats: "DOCX / PDF",
      helperNote:
        "Sudah ditandatangani mitra (lihat catatan pengecualian di panduan).",
      isRequired: true,
      fileUrl: snapshot.drafPksUrl,
      displayFileName: buildBerkasSubjectFileName({
        slotKey: "drafPks",
        ...subjectContext,
        fileUrl: snapshot.drafPksUrl,
      }),
      uploadedAt: snapshot.pksUploadedAt
        ? snapshot.pksUploadedAt.toISOString()
        : null,
    },
    {
      key: "transkripInstansi",
      nomorSlot: "05",
      label: "Transkrip Nilai dari Instansi",
      subjectFileFormat: "Transkrip_Nilai_Nama Mhs.pdf",
      acceptedFormats: "PDF",
      helperNote:
        "Gunakan transkrip dari tempat MBKM atau format Panduan P3NK.",
      isRequired: true,
      fileUrl: snapshot.transkripInstansiUrl,
      displayFileName: buildBerkasSubjectFileName({
        slotKey: "transkripInstansi",
        ...subjectContext,
        fileUrl: snapshot.transkripInstansiUrl,
      }),
      uploadedAt: snapshot.transkripUploadedAt
        ? snapshot.transkripUploadedAt.toISOString()
        : null,
    },
    {
      key: "presentasi",
      nomorSlot: "06",
      label: "Rekaman Presentasi Aplikasi / Kegiatan",
      subjectFileFormat: "presentasi_Nama Mhs.mp4",
      acceptedFormats: "MP4 (maks. 10 menit)",
      helperNote:
        "Video rekaman presentasi aplikasi yang dikerjakan atau kegiatan yang dilaksanakan, durasi maks. 10 menit.",
      isRequired: true,
      fileUrl: snapshot.presentasiUrl,
      displayFileName: buildBerkasSubjectFileName({
        slotKey: "presentasi",
        ...subjectContext,
        fileUrl: snapshot.presentasiUrl,
      }),
      uploadedAt: snapshot.presentasiUploadedAt
        ? snapshot.presentasiUploadedAt.toISOString()
        : null,
    },
    {
      key: "sertifikat",
      nomorSlot: "07",
      label: "Sertifikat Kegiatan / Kompetensi",
      subjectFileFormat: "Sertifikat_NamaKegiatan/NamaKompetensi_Nama Mhs.pdf",
      acceptedFormats: "PDF",
      isRequired: false,
      fileUrl: snapshot.sertifikatUrl,
      displayFileName: buildBerkasSubjectFileName({
        slotKey: "sertifikat",
        ...subjectContext,
        fileUrl: snapshot.sertifikatUrl,
      }),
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
    presentasiUrl: snapshot.presentasiUrl,
    presentasiUploadedAt: snapshot.presentasiUploadedAt
      ? snapshot.presentasiUploadedAt.toISOString()
      : null,
    sertifikatUrl: snapshot.sertifikatUrl,
    sertifikatUploadedAt: snapshot.sertifikatUploadedAt
      ? snapshot.sertifikatUploadedAt.toISOString()
      : null,
    slots,
    nilaiInstansi: snapshot.nilaiInstansi,
    jumlahTerunggah: completeness.jumlahTerunggah,
    wajibTerunggahCount: completeness.wajibTerunggahCount,
    totalWajibCount: completeness.totalWajibCount,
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
    presentasiUrl: row.presentasiUrl,
    presentasiUploadedAt: row.presentasiUploadedAt,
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
    presentasiUrl: null,
    presentasiUploadedAt: null,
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
          progresPersen: 14,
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
        {
          namaMahasiswa: ownPendataan.mahasiswa.user.nama,
          namaInstansi: ownPendataan.namaInstansi,
        },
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
      {
        namaMahasiswa: targetPendataan.mahasiswa.user.nama,
        namaInstansi: targetPendataan.namaInstansi,
      },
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
  const [presentasiUrl, presentasiUploadedAt] = resolveUrlAndTime(
    base.presentasiUrl,
    base.presentasiUploadedAt,
    patch.presentasiUrl,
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
    presentasiUrl,
    presentasiUploadedAt,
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
    [previous.presentasiUrl, next.presentasiUrl],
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
      presentasiUrl: merged.presentasiUrl,
      presentasiUploadedAt: merged.presentasiUploadedAt,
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
      presentasiUrl: merged.presentasiUrl,
      presentasiUploadedAt: merged.presentasiUploadedAt,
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
      {
        namaMahasiswa: pendataan.mahasiswa.user.nama,
        namaInstansi: pendataan.namaInstansi,
      },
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
        "Pengiriman ditolak karena masih terdapat berkas wajib (Slot 01 - 06) yang belum dilengkapi.",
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
        presentasiUrl: merged.presentasiUrl,
        presentasiUploadedAt: merged.presentasiUploadedAt,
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
        presentasiUrl: merged.presentasiUrl,
        presentasiUploadedAt: merged.presentasiUploadedAt,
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
      {
        namaMahasiswa: pendataan.mahasiswa.user.nama,
        namaInstansi: pendataan.namaInstansi,
      },
    ),
  };
}

export async function syncMahasiswaLogbookToBerkasAkhir(
  context: ApiAuthContext,
): Promise<BerkasAkhirResponseDto> {
  if (!context.mahasiswa || !context.mahasiswa.statusAktif) {
    throw new ApiHttpError(
      403,
      "Hanya mahasiswa berstatus aktif yang dapat menyinkronkan logbook ke berkas akhir.",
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
      "Seluruh berkas akhir telah dikirimkan secara final sehingga tidak dapat disinkronkan ulang.",
    );
  }

  const fullPendataan = await prisma.pendataanMagang.findUnique({
    where: { id: pendataan.id },
    include: {
      mahasiswa: {
        include: {
          user: { select: { nama: true } },
        },
      },
      semester: {
        select: { namaSemester: true, kodeSemester: true },
      },
      dosenPembimbing: {
        select: { namaBergelar: true, nip: true },
      },
      logbooks: {
        orderBy: [{ tanggal: "asc" }, { mingguKe: "asc" }, { createdAt: "asc" }],
      },
    },
  });

  if (!fullPendataan || fullPendataan.logbooks.length === 0) {
    throw new ApiHttpError(
      400,
      "Belum ada catatan logbook kegiatan yang dapat disinkronkan. Isi logbook kegiatan terlebih dahulu.",
    );
  }

  const pdfBuffer = buildLogbookPdfBuffer({
    mahasiswa: {
      nama: fullPendataan.mahasiswa.user.nama,
      nim: fullPendataan.mahasiswa.nim,
      prodi: fullPendataan.mahasiswa.prodi,
      angkatan: fullPendataan.mahasiswa.angkatan,
    },
    semester: {
      namaSemester: fullPendataan.semester.namaSemester,
      kodeSemester: fullPendataan.semester.kodeSemester,
    },
    pendataan: {
      namaInstansi: fullPendataan.namaInstansi,
      posisi: fullPendataan.posisi,
      jenisProgram: fullPendataan.jenisProgram,
      pembimbingLapangan: fullPendataan.pembimbingLapangan,
      tanggalMulai: fullPendataan.tanggalMulai,
      tanggalSelesai: fullPendataan.tanggalSelesai,
    },
    dosenPembimbing: {
      namaBergelar: resolveDosenPembimbing({
        dosenPembimbingNama: fullPendataan.dosenPembimbingNama,
        dosenPembimbing: fullPendataan.dosenPembimbing
          ? {
              id: "",
              nip: fullPendataan.dosenPembimbing.nip,
              namaBergelar: fullPendataan.dosenPembimbing.namaBergelar,
            }
          : null,
      }).namaBergelar,
      nip: fullPendataan.dosenPembimbing?.nip ?? "-",
    },
    entries: fullPendataan.logbooks.map((lb) => ({
      mingguKe: lb.mingguKe,
      tanggal: lb.tanggal,
      jenisCatatan: lb.jenisCatatan,
      deskripsiKegiatan: lb.deskripsiKegiatan,
      statusValidasi: lb.statusValidasi,
      catatanPembimbing: lb.catatanPembimbing,
    })),
    generatedAt: new Date(),
  });

  const fileName = buildLogbookPdfFileName(fullPendataan.mahasiswa.user.nama);
  const uploaded = await saveGeneratedFileBuffer({
    buffer: pdfBuffer,
    originalName: fileName,
    category: "berkas-akhir",
    mimeType: "application/pdf",
  });

  return saveMahasiswaBerkasAkhirDraft(context, {
    rubrikKonversiUrl: uploaded.fileUrl,
  });
}
