import type { NextRequest } from "next/server";
import { penilaiansListQuerySchema } from "@/features/penilaians/schemas/penilaian.schema";
import { listPenilaianApplicants } from "@/features/penilaians/services/penilaian.server";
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

    const sp = request.nextUrl.searchParams;
    const query = penilaiansListQuerySchema.parse({
      matakuliahId: sp.get("matakuliahId") ?? undefined,
      semesterId: sp.get("semesterId") ?? undefined,
      status: sp.get("status") ?? undefined,
      angkatan: sp.get("angkatan") ?? undefined,
      startDate: sp.get("startDate") ?? undefined,
      endDate: sp.get("endDate") ?? undefined,
      q: sp.get("q") ?? undefined,
      page: sp.get("page") ?? undefined,
      limit: sp.get("limit") ?? undefined,
    });

    const data = await listPenilaianApplicants(auth.context, query);
    return jsonSuccess(
      "Daftar pengajuan konversi mata kuliah berhasil dimuat.",
      data,
    );
  } catch (error: unknown) {
    return handleApiError(
      error,
      "Gagal memuat daftar pengajuan konversi mata kuliah.",
    );
  }
}
