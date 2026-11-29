import { DosenPenilaianDetailView } from "@/features/penilaians/components/dosen-penilaian-detail-view";

interface DosenPenilaianDetailPageProps {
  params: Promise<{
    konversiId: string;
  }>;
}

export default async function DosenPenilaianDetailPage({
  params,
}: DosenPenilaianDetailPageProps) {
  const { konversiId } = await params;

  return <DosenPenilaianDetailView konversiId={konversiId} />;
}
