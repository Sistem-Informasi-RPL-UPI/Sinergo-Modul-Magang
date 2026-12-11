import type { NextRequest } from "next/server";
import { konversiIdParamSchema } from "@/features/penilaians/schemas/penilaian.schema";
import { unpublishPenilaianKonversi } from "@/features/penilaians/services/penilaian.server";
import { requireApiSession } from "@/libs/api-auth";
import { handleApiError } from "@/utils/api-error";
import { jsonSuccess } from "@/utils/api-response";

interface UnpublishPenilaianRouteContext {
  params: Promise<{
    konversiId: string;
  }>;
}

export async function POST(
  _request: NextRequest,
  context: UnpublishPenilaianRouteContext,
) {
  try {
    const auth = await requireApiSession({
      allowedRoles: ["DOSEN", "KAPRODI", "ADMIN"],
    });
    if (!auth.ok) {
      return auth.response;
    }

    const { konversiId } = konversiIdParamSchema.parse(await context.params);
    const updated = await unpublishPenilaianKonversi(auth.context, konversiId);

    return jsonSuccess(
      "Publikasi nilai konversi berhasil dibatalkan dan dikembalikan ke status draf.",
      updated,
    );
  } catch (error: unknown) {
    return handleApiError(
      error,
      "Gagal membatalkan publikasi nilai konversi mata kuliah.",
    );
  }
}
