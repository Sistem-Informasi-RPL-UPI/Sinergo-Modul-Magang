import type { NextRequest } from "next/server";
import { updatePanduanBerkasSchema } from "@/features/berkas-akhirs/schemas/panduan-berkas.schema";
import {
  getPanduanBerkasConfig,
  updatePanduanBerkasConfig,
} from "@/features/berkas-akhirs/services/panduan-berkas.server";
import { requireApiSession } from "@/libs/api-auth";
import { ApiHttpError, handleApiError } from "@/utils/api-error";
import { jsonSuccess } from "@/utils/api-response";

export async function GET() {
  try {
    const auth = await requireApiSession({
      allowedRoles: ["MAHASISWA", "DOSEN", "ADMIN", "KAPRODI"],
    });
    if (!auth.ok) {
      return auth.response;
    }

    const data = await getPanduanBerkasConfig();
    return jsonSuccess("Panduan catatan berkas akhir berhasil diambil.", data);
  } catch (error: unknown) {
    return handleApiError(
      error,
      "Gagal memuat panduan catatan berkas akhir.",
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireApiSession({
      allowedRoles: ["KAPRODI", "ADMIN"],
    });
    if (!auth.ok) {
      return auth.response;
    }

    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      throw new ApiHttpError(400, "Payload JSON tidak sah.");
    }

    const parsed = updatePanduanBerkasSchema.parse(body);
    const updated = await updatePanduanBerkasConfig(auth.context, parsed);

    return jsonSuccess(
      "Catatan panduan berkas akhir berhasil diperbarui.",
      updated,
    );
  } catch (error: unknown) {
    return handleApiError(
      error,
      "Gagal memperbarui catatan panduan berkas akhir.",
    );
  }
}
