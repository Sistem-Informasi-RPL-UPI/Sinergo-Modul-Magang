import type { NextRequest } from "next/server";
import { listDosenBimbingan } from "@/features/penilaians/services/bimbingan.server";
import { requireApiSession } from "@/libs/api-auth";
import { handleApiError } from "@/utils/api-error";
import { jsonSuccess } from "@/utils/api-response";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiSession({
      allowedRoles: ["DOSEN"],
    });
    if (!auth.ok) {
      return auth.response;
    }

    const q = request.nextUrl.searchParams.get("q") ?? undefined;
    const data = await listDosenBimbingan(auth.context, q);

    return jsonSuccess(
      "Daftar mahasiswa bimbingan dan bukti pendukung konversi berhasil dimuat.",
      data,
    );
  } catch (error: unknown) {
    return handleApiError(
      error,
      "Gagal memuat daftar mahasiswa bimbingan dosen.",
    );
  }
}
