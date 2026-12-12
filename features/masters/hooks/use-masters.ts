import { useQuery } from "@tanstack/react-query";
import type {
  MasterDosensQueryInput,
  MasterMatakuliahsQueryInput,
  MasterSemestersQueryInput,
} from "@/features/masters/schemas/master.schema";
import {
  getMasterDosens,
  getMasterMatakuliahs,
  getMasterSemesters,
} from "@/features/masters/services/master.service";

export const masterQueryKeys = {
  semesters: (params?: MasterSemestersQueryInput) =>
    ["masters", "semesters", params ?? {}] as const,
  dosens: (params?: MasterDosensQueryInput) =>
    ["masters", "dosens", params ?? {}] as const,
  matakuliahs: (params?: MasterMatakuliahsQueryInput) =>
    ["masters", "matakuliahs", params ?? {}] as const,
};

const MASTER_STALE_TIME_MS = 10 * 60_000;
const MASTER_GC_TIME_MS = 30 * 60_000;

export function useMasterSemestersQuery(params?: MasterSemestersQueryInput) {
  return useQuery({
    queryKey: masterQueryKeys.semesters(params),
    queryFn: () => getMasterSemesters(params),
    staleTime: MASTER_STALE_TIME_MS,
    gcTime: MASTER_GC_TIME_MS,
  });
}

export function useMasterDosensQuery(params?: MasterDosensQueryInput) {
  return useQuery({
    queryKey: masterQueryKeys.dosens(params),
    queryFn: () => getMasterDosens(params),
    staleTime: MASTER_STALE_TIME_MS,
    gcTime: MASTER_GC_TIME_MS,
  });
}

export function useMasterMatakuliahsQuery(
  params?: MasterMatakuliahsQueryInput,
) {
  return useQuery({
    queryKey: masterQueryKeys.matakuliahs(params),
    queryFn: () => getMasterMatakuliahs(params),
    staleTime: MASTER_STALE_TIME_MS,
    gcTime: MASTER_GC_TIME_MS,
  });
}
