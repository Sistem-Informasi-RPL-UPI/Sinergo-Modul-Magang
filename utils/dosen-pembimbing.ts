export interface ResolvedDosenPembimbing {
  id: string;
  nip: string;
  namaBergelar: string;
}

export function resolveDosenPembimbing(source: {
  dosenPembimbingNama?: string | null;
  dosenPembimbing?: {
    id: string;
    nip: string;
    namaBergelar: string;
  } | null;
}): ResolvedDosenPembimbing {
  const textName = source.dosenPembimbingNama?.trim();
  return {
    id: source.dosenPembimbing?.id ?? "",
    nip: source.dosenPembimbing?.nip ?? "-",
    namaBergelar: textName || source.dosenPembimbing?.namaBergelar || "-",
  };
}
