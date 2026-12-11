import { DosenPenilaianListView } from "@/features/penilaians/components/dosen-penilaian-list-view";

interface DosenPenilaianPageProps {
  searchParams: Promise<{
    konversiId?: string;
  }>;
}

export default async function DosenPenilaianPage({
  searchParams,
}: DosenPenilaianPageProps) {
  const { konversiId } = await searchParams;
  return <DosenPenilaianListView initialKonversiId={konversiId ?? null} />;
}
