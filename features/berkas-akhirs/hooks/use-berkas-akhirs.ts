import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  BerkasAkhirQueryInput,
  SubmitBerkasAkhirInput,
  UpdateBerkasAkhirDraftInput,
} from "@/features/berkas-akhirs/schemas/berkas-akhir.schema";
import {
  getBerkasAkhir,
  saveBerkasAkhirDraft,
  submitBerkasAkhir,
} from "@/features/berkas-akhirs/services/berkas-akhir.service";
import { pendataanQueryKeys } from "@/features/pendataans/hooks/use-pendataans";

export const berkasAkhirQueryKeys = {
  all: ["berkas-akhirs"] as const,
  detail: (params?: BerkasAkhirQueryInput) =>
    ["berkas-akhirs", "detail", params ?? {}] as const,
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
