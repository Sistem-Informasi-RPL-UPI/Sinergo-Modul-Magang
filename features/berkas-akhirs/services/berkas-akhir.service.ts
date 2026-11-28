import type {
  BerkasAkhirQueryInput,
  SubmitBerkasAkhirInput,
  UpdateBerkasAkhirDraftInput,
} from "@/features/berkas-akhirs/schemas/berkas-akhir.schema";
import type { BerkasAkhirResponseDto } from "@/features/berkas-akhirs/types/berkas-akhir.type";
import { apiClient } from "@/libs/axios";
import type { ApiResponse } from "@/types";

export async function getBerkasAkhir(
  params?: BerkasAkhirQueryInput,
): Promise<BerkasAkhirResponseDto> {
  const { data } = await apiClient.get<ApiResponse<BerkasAkhirResponseDto>>(
    "/berkas-akhirs",
    { params },
  );
  return data.data;
}

export async function saveBerkasAkhirDraft(
  payload: UpdateBerkasAkhirDraftInput,
): Promise<BerkasAkhirResponseDto> {
  const { data } = await apiClient.put<ApiResponse<BerkasAkhirResponseDto>>(
    "/berkas-akhirs",
    payload,
  );
  return data.data;
}

export async function submitBerkasAkhir(
  payload: SubmitBerkasAkhirInput = {},
): Promise<BerkasAkhirResponseDto> {
  const { data } = await apiClient.post<ApiResponse<BerkasAkhirResponseDto>>(
    "/berkas-akhirs",
    payload,
  );
  return data.data;
}
