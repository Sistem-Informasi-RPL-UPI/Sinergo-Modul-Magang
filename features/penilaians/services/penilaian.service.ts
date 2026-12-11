import type {
  HasilKonversiQueryInput,
  PenilaiansListQueryInput,
  UpsertPenilaianRubrikInput,
} from "@/features/penilaians/schemas/penilaian.schema";
import type {
  DosenBimbinganListResponseDto,
  HasilKonversiResponseDto,
  PenilaianEvaluationDetailDto,
  PenilaiansListResponseDto,
} from "@/features/penilaians/types/penilaian.type";
import { apiClient } from "@/libs/axios";
import type { ApiResponse } from "@/types";

export async function getPenilaians(
  params?: PenilaiansListQueryInput,
): Promise<PenilaiansListResponseDto> {
  const { data } = await apiClient.get<ApiResponse<PenilaiansListResponseDto>>(
    "/penilaians",
    { params },
  );
  return data.data;
}

export async function getPenilaianDetail(
  konversiId: string,
): Promise<PenilaianEvaluationDetailDto> {
  const { data } = await apiClient.get<
    ApiResponse<PenilaianEvaluationDetailDto>
  >(`/penilaians/${konversiId}`);
  return data.data;
}

export async function savePenilaianDraft(input: {
  konversiId: string;
  payload: UpsertPenilaianRubrikInput;
}): Promise<PenilaianEvaluationDetailDto> {
  const { data } = await apiClient.put<
    ApiResponse<PenilaianEvaluationDetailDto>
  >(`/penilaians/${input.konversiId}`, input.payload);
  return data.data;
}

export async function publishPenilaian(input: {
  konversiId: string;
  payload: UpsertPenilaianRubrikInput;
}): Promise<PenilaianEvaluationDetailDto> {
  const { data } = await apiClient.post<
    ApiResponse<PenilaianEvaluationDetailDto>
  >(`/penilaians/${input.konversiId}`, input.payload);
  return data.data;
}

export async function unpublishPenilaian(
  konversiId: string,
): Promise<PenilaianEvaluationDetailDto> {
  const { data } = await apiClient.post<
    ApiResponse<PenilaianEvaluationDetailDto>
  >(`/penilaians/${konversiId}/unpublish`);
  return data.data;
}

export async function getHasilKonversi(
  params?: HasilKonversiQueryInput,
): Promise<HasilKonversiResponseDto> {
  const { data } = await apiClient.get<ApiResponse<HasilKonversiResponseDto>>(
    "/penilaians/hasil-konversi",
    { params },
  );
  return data.data;
}

export async function getDosenBimbingan(
  q?: string,
): Promise<DosenBimbinganListResponseDto> {
  const { data } = await apiClient.get<
    ApiResponse<DosenBimbinganListResponseDto>
  >("/dosen/bimbingan", {
    params: q ? { q } : undefined,
  });
  return data.data;
}
