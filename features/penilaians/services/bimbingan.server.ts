import {
  type Prisma,
  StatusBerkasAkhir,
  StatusPendataan,
  StatusPengesahanSk,
  StatusValidasiLogbook,
} from "@prisma/client";
import type {
  BimbinganItemDto,
  DosenBimbinganListResponseDto,
} from "@/features/penilaians/types/penilaian.type";
import type { ApiAuthContext } from "@/libs/api-auth";
import { prisma } from "@/libs/prisma";
import type { GradeLetterType } from "@/types";
import { ApiHttpError } from "@/utils/api-error";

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

export async function listDosenBimbingan(
  context: ApiAuthContext,
  rawQuery?: string,
): Promise<DosenBimbinganListResponseDto> {
  if (!context.dosen) {
    throw new ApiHttpError(
      403,
      "Hanya akun Dosen yang dapat mengakses daftar mahasiswa bimbingan.",
    );
  }

  const q = rawQuery?.trim() ?? "";

  const whereClause: Prisma.PendataanMagangWhereInput = {
    statusPendataan: StatusPendataan.TERVERIFIKASI,
    OR: [
      { dosenPembimbingId: context.dosen.id },
      { dosenKunjungId: context.dosen.id },
    ],
    ...(q
      ? {
          AND: [
            {
              OR: [
                { namaInstansi: { contains: q } },
                { posisi: { contains: q } },
                {
                  mahasiswa: {
                    OR: [
                      { nim: { contains: q } },
                      { user: { nama: { contains: q } } },
                    ],
                  },
                },
              ],
            },
          ],
        }
      : {}),
  };

  const rows = await prisma.pendataanMagang.findMany({
    where: whereClause,
    include: {
      mahasiswa: {
        include: {
          user: { select: { nama: true } },
        },
      },
      semester: {
        select: {
          kodeSemester: true,
          namaSemester: true,
        },
      },
      konversiMks: {
        include: {
          matakuliah: {
            select: {
              kodeMk: true,
              namaMk: true,
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
      logbooks: {
        orderBy: [{ mingguKe: "desc" }, { tanggal: "desc" }],
      },
      berkasAkhir: true,
      dokumenSks: {
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: [{ updatedAt: "desc" }],
  });

  let totalLogbookMenunggu = 0;
  let berkasLengkap = 0;
  let totalSkDisahkan = 0;

  const items: BimbinganItemDto[] = rows.map((row) => {
    let tervalidasi = 0;
    let menungguValidasi = 0;
    let perluRevisi = 0;

    for (const lb of row.logbooks) {
      if (lb.statusValidasi === StatusValidasiLogbook.TERVALIDASI) {
        tervalidasi += 1;
      } else if (lb.statusValidasi === StatusValidasiLogbook.MENUNGGU_VALIDASI) {
        menungguValidasi += 1;
      } else if (lb.statusValidasi === StatusValidasiLogbook.PERLU_REVISI) {
        perluRevisi += 1;
      }
    }

    totalLogbookMenunggu += menungguValidasi;

    const berkas = row.berkasAkhir;
    const wajibTerunggahCount = berkas
      ? [
          berkas.loaUrl,
          berkas.rubrikKonversiUrl,
          berkas.laporanAkhirUrl,
          berkas.drafPksUrl,
          berkas.transkripInstansiUrl,
          berkas.presentasiUrl,
        ].filter(Boolean).length
      : 0;

    if (berkas?.statusBerkas === StatusBerkasAkhir.LENGKAP_DIKIRIM) {
      berkasLengkap += 1;
    }

    totalSkDisahkan += row.dokumenSks.filter(
      (sk) => sk.statusPengesahan === StatusPengesahanSk.DISAHKAN,
    ).length;

    return {
      pendataanId: row.id,
      peranPembimbing:
        row.dosenPembimbingId === context.dosen!.id
          ? "PEMBIMBING_UTAMA"
          : "DOSEN_KUNJUNG",
      mahasiswa: {
        id: row.mahasiswa.id,
        nama: row.mahasiswa.user.nama,
        nim: row.mahasiswa.nim,
        prodi: row.mahasiswa.prodi,
        angkatan: row.mahasiswa.angkatan,
      },
      semester: {
        kodeSemester: row.semester.kodeSemester,
        namaSemester: row.semester.namaSemester,
      },
      pendataan: {
        namaInstansi: row.namaInstansi,
        alamatInstansi: row.alamatInstansi,
        posisi: row.posisi,
        jenisProgram: row.jenisProgram,
        modeKegiatan: row.modeKegiatan,
        tanggalMulai: row.tanggalMulai.toISOString().slice(0, 10),
        tanggalSelesai: row.tanggalSelesai.toISOString().slice(0, 10),
        pembimbingLapangan: row.pembimbingLapangan,
        fileLoaAwalUrl: row.fileLoaAwalUrl,
        fileLoaAwalNama: row.fileLoaAwalNama,
      },
      konversiMks: row.konversiMks.map((mk) => ({
        id: mk.id,
        kodeMk: mk.matakuliah.kodeMk,
        namaMk: mk.matakuliah.namaMk,
        sksKonversi: mk.sksKonversi,
        statusPenilaian: mk.statusPenilaian,
        nilaiAkhir: mk.nilaiAkhir !== null ? Number(mk.nilaiAkhir) : null,
        nilaiHuruf: asGradeLetterOrNull(mk.nilaiHuruf),
      })),
      dokumenSks: row.dokumenSks.map((sk) => ({
        id: sk.id,
        nomorSk: sk.nomorSk,
        jenisSk: sk.jenisSk,
        statusPengesahan: sk.statusPengesahan,
      })),
      buktiPendukung: {
        logbookSummary: {
          totalEntri: row.logbooks.length,
          tervalidasi,
          menungguValidasi,
          perluRevisi,
          items: row.logbooks.map((lb) => ({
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
    };
  });

  return {
    dosen: {
      id: context.dosen.id,
      nip: context.dosen.nip,
      namaBergelar: context.dosen.namaBergelar,
    },
    stats: {
      totalMahasiswa: items.length,
      totalLogbookMenunggu,
      berkasLengkap,
      totalSkDisahkan,
    },
    items,
  };
}
