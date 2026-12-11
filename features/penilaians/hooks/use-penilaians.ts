import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authQueryKeys } from "@/features/auths/hooks/use-auth-profile";
import type {
  HasilKonversiQueryInput,
  PenilaiansListQueryInput,
  UpsertPenilaianRubrikInput,
} from "@/features/penilaians/schemas/penilaian.schema";
import {
  getDosenBimbingan,
  getHasilKonversi,
  getPenilaianDetail,
  getPenilaians,
  publishPenilaian,
  savePenilaianDraft,
  unpublishPenilaian,
} from "@/features/penilaians/services/penilaian.service";

export const penilaianQueryKeys = {
  all: ["penilaians"] as const,
  list: (params?: PenilaiansListQueryInput) =>
    ["penilaians", "list", params ?? {}] as const,
  detail: (konversiId: string) =>
    ["penilaians", "detail", konversiId] as const,
  hasilKonversi: (params?: HasilKonversiQueryInput) =>
    ["penilaians", "hasil-konversi", params ?? {}] as const,
  bimbingan: (q?: string) => ["penilaians", "bimbingan", q ?? ""] as const,
};

export function usePenilaiansQuery(
  params?: PenilaiansListQueryInput,
  enabled = true,
) {
  return useQuery({
    queryKey: penilaianQueryKeys.list(params),
    queryFn: () => getPenilaians(params),
    enabled,
  });
}

export function usePenilaianDetailQuery(konversiId: string | null) {
  return useQuery({
    queryKey: penilaianQueryKeys.detail(konversiId ?? ""),
    queryFn: () => getPenilaianDetail(konversiId ?? ""),
    enabled: Boolean(konversiId),
  });
}

export function useSavePenilaianDraftMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      konversiId: string;
      payload: UpsertPenilaianRubrikInput;
    }) => savePenilaianDraft(input),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: penilaianQueryKeys.all }),
        queryClient.invalidateQueries({
          queryKey: penilaianQueryKeys.detail(variables.konversiId),
        }),
        queryClient.invalidateQueries({ queryKey: authQueryKeys.profileMe }),
      ]);
    },
  });
}

export function usePublishPenilaianMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      konversiId: string;
      payload: UpsertPenilaianRubrikInput;
    }) => publishPenilaian(input),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: penilaianQueryKeys.all }),
        queryClient.invalidateQueries({
          queryKey: penilaianQueryKeys.detail(variables.konversiId),
        }),
        queryClient.invalidateQueries({ queryKey: authQueryKeys.profileMe }),
      ]);
    },
  });
}

export function useUnpublishPenilaianMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (konversiId: string) => unpublishPenilaian(konversiId),
    onSuccess: async (_data, konversiId) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: penilaianQueryKeys.all }),
        queryClient.invalidateQueries({
          queryKey: penilaianQueryKeys.detail(konversiId),
        }),
        queryClient.invalidateQueries({ queryKey: authQueryKeys.profileMe }),
      ]);
    },
  });
}

export function useHasilKonversiQuery(
  params?: HasilKonversiQueryInput,
  enabled = true,
) {
  return useQuery({
    queryKey: penilaianQueryKeys.hasilKonversi(params),
    queryFn: () => getHasilKonversi(params),
    enabled,
  });
}

export function useDosenBimbinganQuery(q?: string, enabled = true) {
  return useQuery({
    queryKey: penilaianQueryKeys.bimbingan(q),
    queryFn: () => getDosenBimbingan(q),
    enabled,
  });
}
