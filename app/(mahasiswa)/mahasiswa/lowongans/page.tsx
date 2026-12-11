import { MahasiswaSemuaLowonganView } from "@/features/lowongans/components/mahasiswa-semua-lowongan-view";

interface MahasiswaSemuaLowonganPageProps {
  searchParams: Promise<{
    tab?: string;
  }>;
}

export default async function MahasiswaSemuaLowonganPage({
  searchParams,
}: MahasiswaSemuaLowonganPageProps) {
  const { tab } = await searchParams;
  return (
    <MahasiswaSemuaLowonganView
      initialSource={tab === "tersimpan" ? "SAVED" : "ALL"}
    />
  );
}
