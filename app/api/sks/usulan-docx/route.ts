import {
  JenisDokumenSk,
  RoleUser,
  StatusPendataan,
} from "@prisma/client";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireApiSession } from "@/libs/api-auth";
import { prisma } from "@/libs/prisma";
import { ApiHttpError, handleApiError } from "@/utils/api-error";
import { buildSkUsulanDocxBuffer } from "@/utils/sk-docx-builder";

const usulanDocxQuerySchema = z.object({
  jenisSk: z
    .nativeEnum(JenisDokumenSk)
    .default(JenisDokumenSk.SK_PENUGASAN),
  pendataanId: z.string().uuid("ID pendataan tidak sah.").optional(),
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
      jenisSk: sp.get("jenisSk") ?? undefined,
      pendataanId: sp.get("pendataanId") || undefined,
      nomorUsulan: sp.get("nomorUsulan") || undefined,
    });

    const activeSemester = await prisma.periodeSemester.findFirst({
      where: { isAktif: true },
      orderBy: { kodeSemester: "desc" },
    });

    const pendataans = await prisma.pendataanMagang.findMany({
      where: query.pendataanId
        ? {
            id: query.pendataanId,
            statusPendataan: StatusPendataan.TERVERIFIKASI,
          }
        : {
            statusPendataan: StatusPendataan.TERVERIFIKASI,
            ...(activeSemester ? { semesterId: activeSemester.id } : {}),
          },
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
        "Belum ada pendataan mahasiswa terverifikasi untuk digenerate menjadi usulan SK (.docx).",
      );
    }

    const kaprodiUser = await prisma.user.findFirst({
      where: { role: RoleUser.KAPRODI },
      select: { nama: true, nipNim: true },
    });

    const buffer = await buildSkUsulanDocxBuffer({
      jenisSk: query.jenisSk,
      nomorUsulan: query.nomorUsulan,
      namaSemester:
        pendataans[0]?.semester.namaSemester ??
        activeSemester?.namaSemester ??
        "Ganjil 2026/2027",
      kaprodiNama: kaprodiUser?.nama ?? "Dr. Iqbal Al-Farisi, M.Kom.",
      kaprodiNip: kaprodiUser?.nipNim ?? "198204152008121002",
      students: pendataans.map((p) => ({
        nama: p.mahasiswa.user.nama,
        nim: p.mahasiswa.nim,
        namaInstansi: p.namaInstansi,
        posisi: p.posisi,
        tanggalMulai: p.tanggalMulai.toISOString().slice(0, 10),
        tanggalSelesai: p.tanggalSelesai.toISOString().slice(0, 10),
        dosenPembimbing: p.dosenPembimbing.namaBergelar,
        pembimbingLapangan: p.pembimbingLapangan,
        mkKonversiList: p.konversiMks.map(
          (mk) => `${mk.matakuliah.kodeMk} (${mk.matakuliah.sks} SKS)`,
        ),
      })),
    });

    const scopeSuffix =
      pendataans.length === 1
        ? pendataans[0].mahasiswa.nim
        : "REKAP_TERVERIFIKASI";
    const fileName = `Usulan_${query.jenisSk}_${scopeSuffix}.docx`;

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
