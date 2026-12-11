"use client";

import { ErrorStateCard, LoadingStateCard } from "@/components/uis/page-state";
import { ResponsiveTableScroll } from "@/components/uis/responsive-table-scroll";
import { StatusBadge } from "@/components/uis/status-badge";
import { useHasilKonversiQuery } from "@/features/penilaians/hooks/use-penilaians";
import { getApiErrorMessage } from "@/libs/axios";

export function HasilKonversiPanel({ enabled }: { enabled: boolean }) {
  const { data, isLoading, isError, error, refetch } = useHasilKonversiQuery(
    undefined,
    enabled,
  );

  if (!enabled) {
    return null;
  }

  if (isLoading) {
    return <LoadingStateCard title="Memuat hasil nilai konversi" rows={2} />;
  }

  if (isError) {
    return (
      <ErrorStateCard
        title="Gagal memuat hasil konversi mata kuliah"
        message={getApiErrorMessage(
          error,
          "Terjadi kendala saat mengambil rekap nilai konversi.",
        )}
        onRetry={() => void refetch()}
      />
    );
  }

  if (!data || data.items.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Hasil Konversi Mata Kuliah"
      className="rounded-[24px] border border-brand-border/75 bg-white p-4 shadow-card sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-[18px] font-medium text-brand-ink dark:text-slate-100">
            Hasil Nilai Konversi Mata Kuliah
          </h2>
          <p className="mt-0.5 text-[12.5px] text-brand-muted dark:text-slate-400">
            Nilai akhir dan huruf mutu tampil otomatis setelah dipublikasikan
            oleh Dosen Pengampu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone="info">
            {data.summary.mkDipublikasikan}/{data.summary.totalMkKonversi} MK
            Dipublikasikan
          </StatusBadge>
          {data.summary.indeksPrestasiKonversi !== null ? (
            <StatusBadge tone="success">
              IP Konversi: {data.summary.indeksPrestasiKonversi.toFixed(2)}
            </StatusBadge>
          ) : null}
        </div>
      </div>

      <div className="space-y-3 sm:hidden">
        {data.items.map((item) => {
          const isPublished = item.statusPenilaian === "DIPUBLIKASIKAN";

          return (
            <article
              key={`mobile-${item.konversiId}`}
              className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-heading text-sm font-extrabold leading-snug text-brand-ink dark:text-slate-100">
                    {item.kodeMk} · {item.namaMk}
                  </p>
                  <p className="mt-0.5 text-xs text-brand-muted dark:text-slate-400">
                    {item.dosenPengampu.namaBergelar} · {item.sksKonversi} SKS
                  </p>
                </div>
                {isPublished && item.nilaiHuruf ? (
                  <StatusBadge tone="brand" className="shrink-0">
                    {item.nilaiHuruf}
                  </StatusBadge>
                ) : null}
              </div>

              {item.catatanDosenPengampu ? (
                <p className="mt-2 rounded-xl bg-white px-3 py-2 text-[11.5px] text-brand-muted dark:bg-slate-900/70 dark:text-slate-300">
                  Catatan: {item.catatanDosenPengampu}
                </p>
              ) : null}

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 dark:border-slate-700/70">
                <StatusBadge tone={isPublished ? "success" : "warning"}>
                  {isPublished ? "Dipublikasikan" : "Menunggu penilaian"}
                </StatusBadge>
                <span className="font-heading text-sm font-extrabold text-brand-ink tabular-nums dark:text-slate-100">
                  {isPublished && item.nilaiAkhir !== null
                    ? `Nilai: ${item.nilaiAkhir.toFixed(2)}`
                    : "Belum dinilai"}
                </span>
              </div>
            </article>
          );
        })}
      </div>

      <ResponsiveTableScroll className="hidden sm:block">
        <table className="w-full min-w-[640px] border-collapse">
          <thead>
            <tr className="bg-brand-soft text-left text-[11.5px] font-bold text-brand-muted dark:bg-slate-800/70 dark:text-slate-400">
              <th className="rounded-l-2xl px-4 py-3">Mata Kuliah</th>
              <th className="px-4 py-3">Dosen Pengampu</th>
              <th className="px-4 py-3">SKS</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Nilai Akhir</th>
              <th className="rounded-r-2xl px-4 py-3 text-right">Huruf</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-[13px] dark:divide-slate-800">
            {data.items.map((item) => {
              const isPublished = item.statusPenilaian === "DIPUBLIKASIKAN";

              return (
                <tr key={item.konversiId}>
                  <td className="px-4 py-3.5">
                    <p className="font-heading font-extrabold text-brand-ink dark:text-slate-100">
                      {item.kodeMk} · {item.namaMk}
                    </p>
                    {item.catatanDosenPengampu ? (
                      <p className="mt-0.5 text-[11.5px] text-brand-muted dark:text-slate-400">
                        Catatan: {item.catatanDosenPengampu}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3.5 font-medium text-brand-muted dark:text-slate-400">
                    {item.dosenPengampu.namaBergelar}
                  </td>
                  <td className="px-4 py-3.5 font-bold text-brand-ink dark:text-slate-100">
                    {item.sksKonversi} SKS
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge tone={isPublished ? "success" : "warning"}>
                      {isPublished ? "Dipublikasikan" : "Menunggu penilaian"}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3.5 text-right font-heading font-extrabold text-brand-ink dark:text-slate-100">
                    {isPublished && item.nilaiAkhir !== null
                      ? item.nilaiAkhir.toFixed(2)
                      : "-"}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    {isPublished && item.nilaiHuruf ? (
                      <StatusBadge tone="brand">{item.nilaiHuruf}</StatusBadge>
                    ) : (
                      <span className="font-semibold text-brand-muted dark:text-slate-400">-</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </ResponsiveTableScroll>
    </section>
  );
}
