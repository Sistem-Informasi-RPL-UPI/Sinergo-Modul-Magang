import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  getMatakuliahRubrik,
  replaceMatakuliahRubrik,
} from "@/features/penilaians/services/rubrik.server";
import { requireApiSession } from "@/libs/api-auth";
import { ApiHttpError, handleApiError } from "@/utils/api-error";
import { jsonSuccess } from "@/utils/api-response";

interface RubrikRouteContext {
  params: Promise<{
    matakuliahId: string;
  }>;
}

const matakuliahIdParamSchema = z.object({
  matakuliahId: z.string().uuid("ID mata kuliah tidak sah."),
});

const replaceRubrikBodySchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        namaKomponen: z
          .string()
          .trim()
          .min(3, "Nama komponen minimal 3 karakter.")
          .max(150, "Nama komponen maksimal 150 karakter."),
        deskripsiKomponen: z
          .string()
          .trim()
          .min(5, "Deskripsi komponen minimal 5 karakter.")
          .max(1000, "Deskripsi komponen maksimal 1000 karakter."),
        bobotPersen: z.coerce
          .number()
          .positive("Bobot persen wajib lebih dari 0.")
          .max(100, "Bobot persen maksimal 100."),
      }),
    )
    .min(1, "Minimal 1 komponen rubrik wajib tersedia.")
    .max(10, "Maksimal 10 komponen rubrik per mata kuliah."),
});

export async function GET(
  _request: NextRequest,
  context: RubrikRouteContext,
) {
  try {
    const auth = await requireApiSession({ allowedRoles: ["DOSEN"] });
    if (!auth.ok) {
      return auth.response;
    }

    const { matakuliahId } = matakuliahIdParamSchema.parse(
      await context.params,
    );
    const data = await getMatakuliahRubrik(auth.context, matakuliahId);
    return jsonSuccess("Komponen rubrik mata kuliah berhasil dimuat.", data);
  } catch (error: unknown) {
    return handleApiError(error, "Gagal memuat komponen rubrik mata kuliah.");
  }
}

export async function PUT(
  request: NextRequest,
  context: RubrikRouteContext,
) {
  try {
    const auth = await requireApiSession({ allowedRoles: ["DOSEN"] });
    if (!auth.ok) {
      return auth.response;
    }

    const { matakuliahId } = matakuliahIdParamSchema.parse(
      await context.params,
    );
    const rawBody = await request.json().catch(() => null);
    if (!rawBody || typeof rawBody !== "object") {
      throw new ApiHttpError(400, "Body permintaan harus berformat JSON objek.");
    }

    const parsed = replaceRubrikBodySchema.parse(rawBody);
    const updated = await replaceMatakuliahRubrik(
      auth.context,
      matakuliahId,
      parsed.items,
    );
    return jsonSuccess(
      "Komponen dan bobot rubrik mata kuliah berhasil diperbarui.",
      updated,
    );
  } catch (error: unknown) {
    return handleApiError(error, "Gagal menyimpan komponen rubrik mata kuliah.");
  }
}
