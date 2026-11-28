import type { NextRequest } from "next/server";
import {
  berkasAkhirQuerySchema,
  submitBerkasAkhirSchema,
  updateBerkasAkhirDraftSchema,
} from "@/features/berkas-akhirs/schemas/berkas-akhir.schema";
import {
  getBerkasAkhirData,
  saveMahasiswaBerkasAkhirDraft,
  submitMahasiswaBerkasAkhir,
} from "@/features/berkas-akhirs/services/berkas-akhir.server";
import { requireApiSession } from "@/libs/api-auth";
import { ApiHttpError, handleApiError } from "@/utils/api-error";
import { jsonSuccess } from "@/utils/api-response";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiSession();
    if (!auth.ok) {
      return auth.response;
    }

    const sp = request.nextUrl.searchParams;
    const query = berkasAkhirQuerySchema.parse({
      semesterId: sp.get("semesterId") ?? undefined,
      pendataanId: sp.get("pendataanId") ?? undefined,
    });

    const data = await getBerkasAkhirData(auth.context, query);
    return jsonSuccess("Status pengumpulan berkas akhir berhasil dimuat.", data);
  } catch (error: unknown) {
    return handleApiError(
      error,
      "Gagal memuat status pengumpulan berkas akhir.",
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireApiSession({
      allowedRoles: ["MAHASISWA"],
    });
    if (!auth.ok) {
      return auth.response;
    }

    const rawBody = await request.json().catch(() => null);
    if (!rawBody || typeof rawBody !== "object") {
      throw new ApiHttpError(400, "Body permintaan harus berformat JSON objek.");
    }

    const parsed = updateBerkasAkhirDraftSchema.parse(rawBody);
    const saved = await saveMahasiswaBerkasAkhirDraft(auth.context, parsed);

    return jsonSuccess("Perubahan berkas akhir berhasil disimpan.", saved);
  } catch (error: unknown) {
    return handleApiError(error, "Gagal menyimpan perubahan berkas akhir.");
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiSession({
      allowedRoles: ["MAHASISWA"],
    });
    if (!auth.ok) {
      return auth.response;
    }

    const rawBody = await request.json().catch(() => ({}));
    if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
      throw new ApiHttpError(400, "Body permintaan harus berformat JSON objek.");
    }

    const parsed = submitBerkasAkhirSchema.parse(rawBody);
    const submitted = await submitMahasiswaBerkasAkhir(auth.context, parsed);

    return jsonSuccess(
      "Seluruh berkas akhir berhasil dikirimkan secara resmi dan siap dinilai dosen pengampu.",
      submitted,
      201,
    );
  } catch (error: unknown) {
    return handleApiError(
      error,
      "Gagal mengirimkan paket berkas akhir mahasiswa.",
    );
  }
}
