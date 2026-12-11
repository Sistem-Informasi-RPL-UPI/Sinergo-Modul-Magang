import { redirect } from "next/navigation";

interface DosenPenilaianDetailPageProps {
  params: Promise<{
    konversiId: string;
  }>;
}

export default async function DosenPenilaianDetailPage({
  params,
}: DosenPenilaianDetailPageProps) {
  const { konversiId } = await params;
  redirect(`/dosen/penilaian?konversiId=${encodeURIComponent(konversiId)}`);
}
