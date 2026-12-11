import { syncMahasiswaLogbookToBerkasAkhir } from "@/features/berkas-akhirs/services/berkas-akhir.server";
import { requireApiSession } from "@/libs/api-auth";
import { handleApiError } from "@/utils/api-error";
import { jsonSuccess } from "@/utils/api-response";

export async function POST() {
  try {
    const auth = await requireApiSession({ allowedRoles: ["MAHASISWA"] });
    if (!auth.ok) {
      return auth.response;
    }

    const data = await syncMahasiswaLogbookToBerkasAkhir(auth.context);
    return jsonSuccess(
      "Logbook kegiatan berhasil diekspor ke PDF dan disinkronkan ke berkas akhir.",
      data,
    );
  } catch (error: unknown) {
    return handleApiError(
      error,
      "Gagal menyinkronkan logbook kegiatan ke berkas akhir.",
    );
  }
}
