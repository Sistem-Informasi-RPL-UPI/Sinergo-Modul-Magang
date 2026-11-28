import type { NextRequest } from "next/server";
import { hasilKonversiQuerySchema } from "@/features/penilaians/schemas/penilaian.schema";
import { getHasilKonversiData } from "@/features/penilaians/services/penilaian.server";
import { requireApiSession } from "@/libs/api-auth";
import { handleApiError } from "@/utils/api-error";
import { jsonSuccess } from "@/utils/api-response";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiSession();
    if (!auth.ok) {
      return auth.response;
    }

    const sp = request.nextUrl.searchParams;
    const query = hasilKonversiQuerySchema.parse({
      semesterId: sp.get("semesterId") ?? undefined,
      pendataanId: sp.get("pendataanId") ?? undefined,
    });

    const data = await getHasilKonversiData(auth.context, query);
    return jsonSuccess(
      "Rekap hasil nilai konversi mata kuliah berhasil dimuat.",
      data,
    );
  } catch (error: unknown) {
    return handleApiError(
      error,
      "Gagal memuat rekap hasil nilai konversi mata kuliah.",
    );
  }
}
