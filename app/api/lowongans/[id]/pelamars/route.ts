import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireApiSession } from "@/libs/api-auth";
import { prisma } from "@/libs/prisma";
import { ApiHttpError, handleApiError } from "@/utils/api-error";
import { jsonSuccess } from "@/utils/api-response";

interface PelamarRouteContext {
  params: Promise<{
    id: string;
  }>;
}

const lowonganIdParamSchema = z.object({
  id: z.string().uuid("ID lowongan tidak sah."),
});

export async function GET(
  _request: NextRequest,
  context: PelamarRouteContext,
) {
  try {
    const auth = await requireApiSession({
      allowedRoles: ["KAPRODI", "ADMIN"],
    });
    if (!auth.ok) {
      return auth.response;
    }

    const { id } = lowonganIdParamSchema.parse(await context.params);

    const lowongan = await prisma.lowonganMagang.findUnique({
      where: { id },
      select: {
        id: true,
        judulLowongan: true,
        namaInstansi: true,
        posisiBidang: true,
        jumlahPelamar: true,
        lamarans: {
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
          },
          orderBy: { tanggalMinat: "desc" },
        },
      },
    });

    if (!lowongan) {
      throw new ApiHttpError(404, "Lowongan magang tidak ditemukan.");
    }

    return jsonSuccess("Daftar pelamar lowongan berhasil dimuat.", {
      lowongan: {
        id: lowongan.id,
        judulLowongan: lowongan.judulLowongan,
        namaInstansi: lowongan.namaInstansi,
        posisiBidang: lowongan.posisiBidang,
        jumlahPelamar: lowongan.lamarans.length,
      },
      pelamars: lowongan.lamarans.map((l) => ({
        id: l.id,
        tanggalMinat: l.tanggalMinat.toISOString(),
        mahasiswa: {
          id: l.mahasiswa.id,
          nim: l.mahasiswa.nim,
          nama: l.mahasiswa.user.nama,
          email: l.mahasiswa.user.email,
          prodi: l.mahasiswa.prodi,
          angkatan: l.mahasiswa.angkatan,
        },
      })),
    });
  } catch (error: unknown) {
    return handleApiError(error, "Gagal memuat daftar pelamar lowongan.");
  }
}
