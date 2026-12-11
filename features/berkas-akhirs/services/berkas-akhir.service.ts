import type {
  BerkasAkhirQueryInput,
  SubmitBerkasAkhirInput,
  UpdateBerkasAkhirDraftInput,
} from "@/features/berkas-akhirs/schemas/berkas-akhir.schema";
import type {
  PanduanBerkasDto,
  UpdatePanduanBerkasInput,
} from "@/features/berkas-akhirs/schemas/panduan-berkas.schema";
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

export async function syncLogbookToBerkasAkhir(): Promise<BerkasAkhirResponseDto> {
  const { data } = await apiClient.post<ApiResponse<BerkasAkhirResponseDto>>(
    "/berkas-akhirs/sync-logbook",
  );
  return data.data;
}

export async function getPanduanBerkas(): Promise<PanduanBerkasDto> {
  const { data } = await apiClient.get<ApiResponse<PanduanBerkasDto>>(
    "/berkas-akhirs/panduan",
  );
  return data.data;
}

export async function updatePanduanBerkas(
  payload: UpdatePanduanBerkasInput,
): Promise<PanduanBerkasDto> {
  const { data } = await apiClient.put<ApiResponse<PanduanBerkasDto>>(
    "/berkas-akhirs/panduan",
    payload,
  );
  return data.data;
}
