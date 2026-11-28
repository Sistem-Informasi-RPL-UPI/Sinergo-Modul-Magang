import type { NextRequest } from "next/server";
import {
  konversiIdParamSchema,
  upsertPenilaianRubrikSchema,
} from "@/features/penilaians/schemas/penilaian.schema";
import {
  getPenilaianEvaluationDetail,
  saveOrPublishPenilaianRubrik,
} from "@/features/penilaians/services/penilaian.server";
import { requireApiSession } from "@/libs/api-auth";
import { ApiHttpError, handleApiError } from "@/utils/api-error";
import { jsonSuccess } from "@/utils/api-response";

interface PenilaianDetailRouteContext {
  params: Promise<{
    konversiId: string;
  }>;
}

export async function GET(
  _request: NextRequest,
  context: PenilaianDetailRouteContext,
) {
  try {
    const auth = await requireApiSession({
      allowedRoles: ["DOSEN", "KAPRODI", "ADMIN"],
    });
    if (!auth.ok) {
      return auth.response;
    }

    const { konversiId } = konversiIdParamSchema.parse(await context.params);
    const detail = await getPenilaianEvaluationDetail(auth.context, konversiId);

    return jsonSuccess(
      "Detail evaluasi konversi mata kuliah berhasil dimuat.",
      detail,
    );
  } catch (error: unknown) {
    return handleApiError(
      error,
      "Gagal memuat detail evaluasi konversi mata kuliah.",
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: PenilaianDetailRouteContext,
) {
  try {
    const auth = await requireApiSession({
      allowedRoles: ["DOSEN", "KAPRODI"],
    });
    if (!auth.ok) {
      return auth.response;
    }

    const { konversiId } = konversiIdParamSchema.parse(await context.params);
    const rawBody = await request.json().catch(() => null);
    if (!rawBody || typeof rawBody !== "object") {
      throw new ApiHttpError(400, "Body permintaan harus berformat JSON objek.");
    }

    const parsed = upsertPenilaianRubrikSchema.parse(rawBody);
    const saved = await saveOrPublishPenilaianRubrik(
      auth.context,
      konversiId,
      parsed,
      "DRAFT",
    );

    return jsonSuccess(
      "Skor evaluasi rubrik berhasil disimpan sebagai draf.",
      saved,
    );
  } catch (error: unknown) {
    return handleApiError(
      error,
      "Gagal menyimpan draf evaluasi konversi mata kuliah.",
    );
  }
}

export async function POST(
  request: NextRequest,
  context: PenilaianDetailRouteContext,
) {
  try {
    const auth = await requireApiSession({
      allowedRoles: ["DOSEN", "KAPRODI"],
    });
    if (!auth.ok) {
      return auth.response;
    }

    const { konversiId } = konversiIdParamSchema.parse(await context.params);
    const rawBody = await request.json().catch(() => null);
    if (!rawBody || typeof rawBody !== "object") {
      throw new ApiHttpError(400, "Body permintaan harus berformat JSON objek.");
    }

    const parsed = upsertPenilaianRubrikSchema.parse(rawBody);
    const published = await saveOrPublishPenilaianRubrik(
      auth.context,
      konversiId,
      parsed,
      "PUBLISH",
    );

    return jsonSuccess(
      "Nilai akhir konversi mata kuliah berhasil dipublikasikan secara resmi.",
      published,
      201,
    );
  } catch (error: unknown) {
    return handleApiError(
      error,
      "Gagal mempublikasikan nilai konversi mata kuliah.",
    );
  }
}
