import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  BerkasAkhirQueryInput,
  SubmitBerkasAkhirInput,
  UpdateBerkasAkhirDraftInput,
} from "@/features/berkas-akhirs/schemas/berkas-akhir.schema";
import type { UpdatePanduanBerkasInput } from "@/features/berkas-akhirs/schemas/panduan-berkas.schema";
import {
  getBerkasAkhir,
  getPanduanBerkas,
  saveBerkasAkhirDraft,
  submitBerkasAkhir,
  syncLogbookToBerkasAkhir,
  updatePanduanBerkas,
} from "@/features/berkas-akhirs/services/berkas-akhir.service";
import { pendataanQueryKeys } from "@/features/pendataans/hooks/use-pendataans";

export const berkasAkhirQueryKeys = {
  all: ["berkas-akhirs"] as const,
  detail: (params?: BerkasAkhirQueryInput) =>
    ["berkas-akhirs", "detail", params ?? {}] as const,
  panduan: ["berkas-akhirs", "panduan"] as const,
};

export function useBerkasAkhirQuery(
  params?: BerkasAkhirQueryInput,
  enabled = true,
) {
  return useQuery({
    queryKey: berkasAkhirQueryKeys.detail(params),
    queryFn: () => getBerkasAkhir(params),
    enabled,
  });
}

export function useSaveBerkasAkhirDraftMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateBerkasAkhirDraftInput) =>
      saveBerkasAkhirDraft(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: berkasAkhirQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: pendataanQueryKeys.all }),
      ]);
    },
  });
}

export function useSubmitBerkasAkhirMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload?: SubmitBerkasAkhirInput) =>
      submitBerkasAkhir(payload ?? {}),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: berkasAkhirQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: pendataanQueryKeys.all }),
      ]);
    },
  });
}

export function useSyncLogbookToBerkasAkhirMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => syncLogbookToBerkasAkhir(),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: berkasAkhirQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: pendataanQueryKeys.all }),
      ]);
    },
  });
}

export function usePanduanBerkasQuery(enabled = true) {
  return useQuery({
    queryKey: berkasAkhirQueryKeys.panduan,
    queryFn: () => getPanduanBerkas(),
    enabled,
  });
}

export function useUpdatePanduanBerkasMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdatePanduanBerkasInput) =>
      updatePanduanBerkas(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: berkasAkhirQueryKeys.panduan,
      });
    },
  });
}
