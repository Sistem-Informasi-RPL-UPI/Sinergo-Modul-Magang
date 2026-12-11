import {
  RoleUser,
  StatusPendataan,
  StatusPenilaianKonversi,
  type Prisma,
} from "@prisma/client";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireApiSession } from "@/libs/api-auth";
import { prisma } from "@/libs/prisma";
import { ApiHttpError, handleApiError } from "@/utils/api-error";
import {
  buildNilaiExcelFileName,
  buildNilaiKonversiExcelBuffer,
} from "@/utils/nilai-excel-builder";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const exportQuerySchema = z.object({
  matakuliahId: z.string().uuid("ID mata kuliah tidak sah."),
  semesterId: z.string().uuid("ID semester tidak sah.").optional(),
  angkatan: z.coerce.number().int().min(2000).max(2100).optional(),
  startDate: z
    .string()
    .regex(ISO_DATE_RE, "Format tanggal mulai harus YYYY-MM-DD.")
    .optional(),
  endDate: z
    .string()
    .regex(ISO_DATE_RE, "Format tanggal selesai harus YYYY-MM-DD.")
    .optional(),
});

function extractAcademicYear(namaSemester: string): string {
  const match = /\b(20\d{2}\s*\/\s*20\d{2})\b/.exec(namaSemester);
  if (match?.[1]) {
    return match[1].replace(/\s+/g, "");
  }
  const year = new Date().getFullYear();
  return `${year - 1}/${year}`;
}

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiSession({
      allowedRoles: [RoleUser.DOSEN, RoleUser.ADMIN, RoleUser.KAPRODI],
    });
    if (!auth.ok) {
      return auth.response;
    }

    const { searchParams } = new URL(request.url);
    const parsed = exportQuerySchema.parse({
      matakuliahId: searchParams.get("matakuliahId") ?? undefined,
      semesterId: searchParams.get("semesterId") ?? undefined,
      angkatan: searchParams.get("angkatan") ?? undefined,
      startDate: searchParams.get("startDate") ?? undefined,
      endDate: searchParams.get("endDate") ?? undefined,
    });

    if (parsed.startDate && parsed.endDate && parsed.startDate > parsed.endDate) {
      throw new ApiHttpError(
        400,
        "Tanggal mulai rentang tidak boleh lebih besar dari tanggal selesai.",
      );
    }

    const mk = await prisma.mataKuliah.findUnique({
      where: { id: parsed.matakuliahId },
      include: {
        dosenPengampu: {
          select: { id: true, namaBergelar: true },
        },
        komponenRubrik: {
          orderBy: { urutan: "asc" },
        },
      },
    });

    if (!mk) {
      throw new ApiHttpError(404, "Mata kuliah tidak ditemukan.");
    }

    if (
      auth.context.user.role === RoleUser.DOSEN &&
      (!auth.context.dosen || mk.dosenPengampuId !== auth.context.dosen.id)
    ) {
      throw new ApiHttpError(
        403,
        "Anda bukan Dosen Pengampu resmi untuk mata kuliah ini.",
      );
    }

    const semester = parsed.semesterId
      ? await prisma.periodeSemester.findUnique({
          where: { id: parsed.semesterId },
        })
      : await prisma.periodeSemester.findFirst({
          where: { isAktif: true },
          orderBy: { kodeSemester: "desc" },
        });

    if (!semester) {
      throw new ApiHttpError(404, "Periode semester aktif tidak ditemukan.");
    }

    const dateFilters: Prisma.PendataanMagangWhereInput[] = [];
    if (parsed.startDate) {
      const startBound = new Date(`${parsed.startDate}T00:00:00.000Z`);
      dateFilters.push({ tanggalSelesai: { gte: startBound } });
    }
    if (parsed.endDate) {
      const endBound = new Date(`${parsed.endDate}T23:59:59.999Z`);
      dateFilters.push({ tanggalMulai: { lte: endBound } });
    }

    const konversiRows = await prisma.konversiMataKuliah.findMany({
      where: {
        matakuliahId: mk.id,
        pendataan: {
          semesterId: semester.id,
          statusPendataan: StatusPendataan.TERVERIFIKASI,
          ...(parsed.angkatan
            ? { mahasiswa: { angkatan: parsed.angkatan } }
            : {}),
          ...(dateFilters.length > 0 ? { AND: dateFilters } : {}),
        },
      },
      include: {
        nilaiRubriks: true,
        pendataan: {
          include: {
            mahasiswa: {
              include: {
                user: { select: { nama: true } },
              },
            },
          },
        },
      },
      orderBy: [{ pendataan: { mahasiswa: { nim: "asc" } } }],
    });

    if (konversiRows.length === 0) {
      throw new ApiHttpError(
        400,
        "Minimal harus ada 1 mahasiswa pengaju konversi terverifikasi yang sesuai filter untuk mengekspor nilai Excel.",
      );
    }

    const gradedRows = konversiRows.filter(
      (row) => row.statusPenilaian !== StatusPenilaianKonversi.BELUM_DINILAI,
    );

    if (gradedRows.length === 0) {
      throw new ApiHttpError(
        400,
        "Export Excel tidak dapat dilakukan karena seluruh mahasiswa pada filter ini masih berstatus Belum Dinilai. Silakan isi dan simpan nilai minimal 1 mahasiswa terlebih dahulu.",
      );
    }

    const components = mk.komponenRubrik.map((k) => ({
      id: k.id,
      namaKomponen: k.namaKomponen,
      bobotPersen: Number(k.bobotPersen),
    }));

    const students = gradedRows.map((row) => {
      const scoresByComponentId: Record<string, number | null> = {};
      for (const nr of row.nilaiRubriks) {
        scoresByComponentId[nr.komponenRubrikId] = Number(nr.skor);
      }

      return {
        nim: row.pendataan.mahasiswa.nim,
        nama: row.pendataan.mahasiswa.user.nama,
        status: (row.statusPenilaian === StatusPenilaianKonversi.DIPUBLIKASIKAN
          ? "NF"
          : "NS") as "NF" | "NS",
        scoresByComponentId,
        nilaiAkhir: row.nilaiAkhir !== null ? Number(row.nilaiAkhir) : null,
      };
    });

    const allFinal =
      students.length > 0 && students.every((s) => s.status === "NF");

    const excelBuffer = await buildNilaiKonversiExcelBuffer({
      kodeMk: mk.kodeMk,
      namaMk: mk.namaMk,
      sks: mk.sks,
      instructorName: mk.dosenPengampu.namaBergelar,
      academicYear: extractAcademicYear(semester.namaSemester),
      semesterLabel: semester.namaSemester,
      prodi: gradedRows[0]?.pendataan.mahasiswa.prodi ?? "Rekayasa Perangkat Lunak",
      components,
      students,
    });

    const fileName = buildNilaiExcelFileName({
      kodeMk: mk.kodeMk,
      namaMk: mk.namaMk,
      allFinal,
    });

    return new NextResponse(new Uint8Array(excelBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${fileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
