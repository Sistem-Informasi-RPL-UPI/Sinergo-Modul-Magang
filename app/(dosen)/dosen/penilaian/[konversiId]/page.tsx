import Link from "next/link";
import { StatusBadge } from "@/components/uis/status-badge";

interface DosenPenilaianDetailPageProps {
  params: Promise<{
    konversiId: string;
  }>;
}

export default async function DosenPenilaianDetailPage({
  params,
}: DosenPenilaianDetailPageProps) {
  const { konversiId } = await params;

  return (
    <section className="space-y-4">
      <Link
        href="/dosen/penilaian"
        className="inline-flex min-h-[44px] items-center gap-2 text-[13px] font-bold text-brand-royal hover:underline"
      >
        <span aria-hidden="true">&larr;</span>
        <span>Kembali ke daftar mahasiswa</span>
      </Link>

      <div className="rounded-[24px] bg-white p-6 shadow-card sm:p-8">
        <StatusBadge tone="brand">Dosen · Evaluasi Konversi</StatusBadge>
        <h1 className="mt-3 font-heading text-2xl font-bold text-brand-ink sm:text-[28px]">
          Detail Evaluasi Rubrik Konversi
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-brand-muted">
          Rute detail penilaian konversi ({konversiId}) siap diintegrasikan
          dengan komponen bukti pendukung, tabel skor rubrik CPMK, dan panel
          hasil konversi pada Tahap UI Dosen.
        </p>
      </div>
    </section>
  );
}
