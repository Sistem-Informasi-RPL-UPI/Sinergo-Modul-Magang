import {
  JenisDokumenSk,
  RoleUser,
  StatusPendataan,
  type Prisma,
} from "@prisma/client";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireApiSession } from "@/libs/api-auth";
import { prisma } from "@/libs/prisma";
import { ApiHttpError, handleApiError } from "@/utils/api-error";
import { resolveDosenPembimbing } from "@/utils/dosen-pembimbing";
import { buildSkUsulanDocxBuffer } from "@/utils/sk-docx-builder";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const usulanDocxQuerySchema = z.object({
  semesterId: z.string().uuid("ID semester tidak sah.").optional(),
  startDate: z
    .string()
    .regex(ISO_DATE_RE, "Format tanggal mulai harus YYYY-MM-DD.")
    .optional(),
  endDate: z
    .string()
    .regex(ISO_DATE_RE, "Format tanggal selesai harus YYYY-MM-DD.")
    .optional(),
  nomorUsulan: z.string().trim().max(100).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiSession({
      allowedRoles: ["ADMIN", "KAPRODI"],
    });
    if (!auth.ok) {
      return auth.response;
    }

    const sp = request.nextUrl.searchParams;
    const query = usulanDocxQuerySchema.parse({
      semesterId: sp.get("semesterId") || undefined,
      startDate: sp.get("startDate") || undefined,
      endDate: sp.get("endDate") || undefined,
      nomorUsulan: sp.get("nomorUsulan") || undefined,
    });

    if (query.startDate && query.endDate && query.startDate > query.endDate) {
      throw new ApiHttpError(
        400,
        "Tanggal mulai rentang tidak boleh lebih besar dari tanggal selesai.",
      );
    }

    const activeSemester = query.semesterId
      ? await prisma.periodeSemester.findUnique({
          where: { id: query.semesterId },
        })
      : await prisma.periodeSemester.findFirst({
          where: { isAktif: true },
          orderBy: { kodeSemester: "desc" },
        });

    const dateConditions: Prisma.PendataanMagangWhereInput[] = [];
    if (query.startDate) {
      const startBound = new Date(`${query.startDate}T00:00:00.000Z`);
      dateConditions.push({
        OR: [
          { verifiedAt: { gte: startBound } },
          { verifiedAt: null, createdAt: { gte: startBound } },
        ],
      });
    }
    if (query.endDate) {
      const endBound = new Date(`${query.endDate}T23:59:59.999Z`);
      dateConditions.push({
        OR: [
          { verifiedAt: { lte: endBound } },
          { verifiedAt: null, createdAt: { lte: endBound } },
        ],
      });
    }

    const whereClause: Prisma.PendataanMagangWhereInput = {
      statusPendataan: StatusPendataan.TERVERIFIKASI,
      ...(activeSemester ? { semesterId: activeSemester.id } : {}),
      ...(dateConditions.length > 0 ? { AND: dateConditions } : {}),
    };

    const pendataans = await prisma.pendataanMagang.findMany({
      where: whereClause,
      include: {
        mahasiswa: {
          include: {
            user: { select: { nama: true } },
          },
        },
        semester: { select: { namaSemester: true } },
        dosenPembimbing: { select: { namaBergelar: true } },
        konversiMks: {
          include: {
            matakuliah: { select: { kodeMk: true, sks: true } },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    if (pendataans.length === 0) {
      throw new ApiHttpError(
        404,
        "Belum ada pendataan mahasiswa terverifikasi pada rentang tanggal yang dipilih untuk digenerate menjadi SK Dosen Pembimbing UPI (.docx).",
      );
    }

    const kaprodiUser = await prisma.user.findFirst({
      where: { role: RoleUser.KAPRODI },
      select: { nama: true, nipNim: true },
    });

    const buffer = await buildSkUsulanDocxBuffer({
      jenisSk: JenisDokumenSk.SK_PEMBIMBING,
      nomorUsulan: query.nomorUsulan,
      namaSemester:
        pendataans[0]?.semester.namaSemester ??
        activeSemester?.namaSemester ??
        "Ganjil 2026/2027",
      kaprodiNama: kaprodiUser?.nama ?? "Mochamad Iqbal Ardimansyah",
      kaprodiNip: kaprodiUser?.nipNim ?? "920190219910328101",
      students: pendataans.map((p) => ({
        nama: p.mahasiswa.user.nama,
        nim: p.mahasiswa.nim,
        namaInstansi: p.namaInstansi,
        posisi: p.posisi,
        tanggalMulai: p.tanggalMulai.toISOString().slice(0, 10),
        tanggalSelesai: p.tanggalSelesai.toISOString().slice(0, 10),
        dosenPembimbing: resolveDosenPembimbing({
          dosenPembimbingNama: p.dosenPembimbingNama,
          dosenPembimbing: p.dosenPembimbing
            ? { id: "", nip: "-", namaBergelar: p.dosenPembimbing.namaBergelar }
            : null,
        }).namaBergelar,
        pembimbingLapangan: p.pembimbingLapangan,
        mkKonversiList: p.konversiMks.map(
          (mk) => `${mk.matakuliah.kodeMk} (${mk.matakuliah.sks} SKS)`,
        ),
      })),
    });

    const rangeSuffix =
      query.startDate || query.endDate
        ? `${query.startDate ?? "awal"}_sd_${query.endDate ?? "akhir"}`
        : "BATCH_TERVERIFIKASI";
    const fileName = `Nota_Dinas_SK_Pembimbing_UPI_${rangeSuffix}.docx`;

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Length": String(buffer.byteLength),
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error: unknown) {
    return handleApiError(
      error,
      "Gagal membuat dokumen Word (.docx) Usulan SK.",
    );
  }
}
