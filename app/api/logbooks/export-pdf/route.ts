import { NextResponse, type NextRequest } from "next/server";
import { StatusPendataan } from "@prisma/client";
import { requireApiSession } from "@/libs/api-auth";
import { prisma } from "@/libs/prisma";
import { ApiHttpError, handleApiError } from "@/utils/api-error";
import { resolveDosenPembimbing } from "@/utils/dosen-pembimbing";
import {
  buildLogbookPdfBuffer,
  buildLogbookPdfFileName,
} from "@/utils/logbook-pdf-builder";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiSession({
      allowedRoles: ["MAHASISWA", "DOSEN", "ADMIN", "KAPRODI"],
    });
    if (!auth.ok) {
      return auth.response;
    }

    const pendataanIdParam =
      request.nextUrl.searchParams.get("pendataanId")?.trim() || undefined;

    let targetPendataanId = pendataanIdParam;

    if (auth.context.user.role === "MAHASISWA") {
      if (!auth.context.mahasiswa) {
        throw new ApiHttpError(403, "Profil mahasiswa tidak ditemukan.");
      }

      const activeSem = await prisma.periodeSemester.findFirst({
        where: { isAktif: true },
        orderBy: { kodeSemester: "desc" },
        select: { id: true },
      });

      const ownPendataan = await prisma.pendataanMagang.findFirst({
        where: {
          mahasiswaId: auth.context.mahasiswa.id,
          ...(targetPendataanId
            ? { id: targetPendataanId }
            : activeSem
              ? { semesterId: activeSem.id }
              : {}),
        },
        select: { id: true, statusPendataan: true },
        orderBy: { createdAt: "desc" },
      });

      if (!ownPendataan) {
        throw new ApiHttpError(
          404,
          "Data pendataan magang aktif tidak ditemukan untuk diekspor.",
        );
      }

      if (ownPendataan.statusPendataan !== StatusPendataan.TERVERIFIKASI) {
        throw new ApiHttpError(
          400,
          "Ekspor PDF logbook hanya tersedia setelah pendataan magang terverifikasi.",
        );
      }

      targetPendataanId = ownPendataan.id;
    } else if (!targetPendataanId) {
      throw new ApiHttpError(
        400,
        "Parameter pendataanId wajib disertakan untuk mengekspor logbook mahasiswa.",
      );
    }

    const pendataan = await prisma.pendataanMagang.findUnique({
      where: { id: targetPendataanId },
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

    if (!pendataan) {
      throw new ApiHttpError(404, "Data pendataan magang tidak ditemukan.");
    }

    if (auth.context.user.role === "DOSEN") {
      if (!auth.context.dosen) {
        throw new ApiHttpError(403, "Profil dosen tidak ditemukan.");
      }
      const isRelated =
        pendataan.dosenPembimbingId === auth.context.dosen.id ||
        pendataan.dosenKunjungId === auth.context.dosen.id;
      if (!isRelated) {
        const teachesCourse = await prisma.konversiMataKuliah.count({
          where: {
            pendataanId: pendataan.id,
            matakuliah: { dosenPengampuId: auth.context.dosen.id },
          },
        });
        if (teachesCourse === 0) {
          throw new ApiHttpError(
            403,
            "Anda tidak berwenang mengekspor logbook mahasiswa pada pendataan ini.",
          );
        }
      }
    }

    const pdfBuffer = buildLogbookPdfBuffer({
      mahasiswa: {
        nama: pendataan.mahasiswa.user.nama,
        nim: pendataan.mahasiswa.nim,
        prodi: pendataan.mahasiswa.prodi,
        angkatan: pendataan.mahasiswa.angkatan,
      },
      semester: {
        namaSemester: pendataan.semester.namaSemester,
        kodeSemester: pendataan.semester.kodeSemester,
      },
      pendataan: {
        namaInstansi: pendataan.namaInstansi,
        posisi: pendataan.posisi,
        jenisProgram: pendataan.jenisProgram,
        pembimbingLapangan: pendataan.pembimbingLapangan,
        tanggalMulai: pendataan.tanggalMulai,
        tanggalSelesai: pendataan.tanggalSelesai,
      },
      dosenPembimbing: {
        namaBergelar: resolveDosenPembimbing({
          dosenPembimbingNama: pendataan.dosenPembimbingNama,
          dosenPembimbing: pendataan.dosenPembimbing
            ? {
                id: "",
                nip: pendataan.dosenPembimbing.nip,
                namaBergelar: pendataan.dosenPembimbing.namaBergelar,
              }
            : null,
        }).namaBergelar,
        nip: pendataan.dosenPembimbing?.nip ?? "-",
      },
      entries: pendataan.logbooks.map((lb) => ({
        mingguKe: lb.mingguKe,
        tanggal: lb.tanggal,
        jenisCatatan: lb.jenisCatatan,
        deskripsiKegiatan: lb.deskripsiKegiatan,
        statusValidasi: lb.statusValidasi,
        catatanPembimbing: lb.catatanPembimbing,
      })),
      generatedAt: new Date(),
    });

    const fileName = buildLogbookPdfFileName(pendataan.mahasiswa.user.nama);

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(pdfBuffer.byteLength),
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });
  } catch (error: unknown) {
    return handleApiError(error, "Gagal mengekspor logbook kegiatan ke PDF.");
  }
}
