"use client";

import { useEffect, useMemo, useState } from "react";
import { Archive, Briefcase, Building2, ExternalLink, FileText, Image as ImageIcon } from "lucide-react";
import { CompanyLogoBox } from "@/components/uis/company-logo-box";
import { ConfirmDialog } from "@/components/uis/confirm-dialog";
import {
  FilePreviewModal,
  type FilePreviewData,
} from "@/components/uis/file-preview-modal";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/uis/page-state";
import { KpiStatCard } from "@/components/uis/kpi-stat-card";
import { ResponsiveTableScroll } from "@/components/uis/responsive-table-scroll";
import { StatusBadge } from "@/components/uis/status-badge";
import {
  useDeleteLowonganMutation,
  useLowongansQuery,
} from "@/features/lowongans/hooks/use-lowongans";
import type { LowonganCardDto } from "@/features/lowongans/types/lowongan.type";
import { getApiErrorMessage } from "@/libs/axios";
import { cn } from "@/utils/cn";

interface KelolaLowonganSectionProps {
  onEditLowongan: (id: string) => void;
  onFeedback: (feedback: { tone: "success" | "error"; text: string }) => void;
}

type StatusFilter = "ALL" | "AKTIF" | "DRAF" | "TUTUP";

const STATUS_FILTERS: ReadonlyArray<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "Semua" },
  { value: "AKTIF", label: "Aktif" },
  { value: "DRAF", label: "Draf" },
  { value: "TUTUP", label: "Ditutup" },
];

const STATUS_BADGE_MAP: Record<
  LowonganCardDto["statusLowongan"],
  { label: string; tone: "success" | "warning" | "neutral" }
> = {
  AKTIF: { label: "Aktif", tone: "success" },
  DRAF: { label: "Draf", tone: "warning" },
  TUTUP: { label: "Ditutup", tone: "neutral" },
};

const shortDateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatDate(raw: string | null): string {
  if (!raw) {
    return "-";
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return raw;
  }
  return shortDateFormatter.format(parsed);
}

export function KelolaLowonganSection({
  onEditLowongan,
  onFeedback,
}: KelolaLowonganSectionProps) {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [page, setPage] = useState(1);
  const [deletingTarget, setDeletingTarget] = useState<LowonganCardDto | null>(
    null,
  );
  const [previewPoster, setPreviewPoster] = useState<FilePreviewData | null>(
    null,
  );

  const handleOpenPosterPreview = (item: LowonganCardDto) => {
    if (!item.posterUrl) {
      return;
    }
    setPreviewPoster({
      url: item.posterUrl,
      title: `Poster ${item.judulLowongan}`,
      fileName: item.namaInstansi,
      previewType: "image",
    });
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryParams = useMemo(
    () => ({
      q: debouncedSearch || undefined,
      status: statusFilter === "ALL" ? undefined : statusFilter,
      page,
      limit: 12,
    }),
    [debouncedSearch, statusFilter, page],
  );

  const { data, isLoading, isError, error, refetch } =
    useLowongansQuery(queryParams);
  const deleteMutation = useDeleteLowonganMutation();

  const stats = data?.summaryStats ?? {
    lowonganAktif: 0,
    drafLowongan: 0,
    lowonganTutup: 0,
    mitraTerhubung: 0,
  };
  const items = data?.items ?? [];
  const pagination = data?.pagination;

  const handleConfirmDelete = async () => {
    if (!deletingTarget) {
      return;
    }
    try {
      await deleteMutation.mutateAsync(deletingTarget.id);
      onFeedback({
        tone: "success",
        text: `Lowongan "${deletingTarget.judulLowongan}" berhasil dihapus.`,
      });
      setDeletingTarget(null);
    } catch (err) {
      onFeedback({
        tone: "error",
        text: getApiErrorMessage(err, "Gagal menghapus lowongan."),
      });
      setDeletingTarget(null);
    }
  };

  return (
    <section aria-label="Ringkasan dan Daftar Lowongan" className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <KpiStatCard
          value={stats.lowonganAktif}
          label="Lowongan aktif"
          icon={<Briefcase className="h-[22px] w-[22px]" strokeWidth={1.85} aria-hidden="true" />}
        />
        <KpiStatCard
          value={stats.drafLowongan}
          label="Draf lowongan"
          icon={<FileText className="h-[22px] w-[22px]" strokeWidth={1.85} aria-hidden="true" />}
        />
        <KpiStatCard
          value={stats.lowonganTutup}
          label="Lowongan ditutup"
          icon={<Archive className="h-[22px] w-[22px]" strokeWidth={1.85} aria-hidden="true" />}
        />
        <KpiStatCard
          value={stats.mitraTerhubung}
          label="Mitra terhubung"
          icon={<Building2 className="h-[22px] w-[22px]" strokeWidth={1.85} aria-hidden="true" />}
        />
      </div>

      <div className="rounded-[24px] border border-brand-border/75 bg-white p-4 shadow-card sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-heading text-lg font-medium text-brand-ink dark:text-slate-100">
                Daftar Lowongan
              </h2>
              <p className="mt-0.5 text-xs text-brand-muted dark:text-slate-400">
                Kelola lowongan dari mitra kampus dan tawaran dosen.
              </p>
            </div>

            <div className="relative w-full shrink-0 sm:w-64">
              <svg
                viewBox="0 0 24 24"
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35"
                />
              </svg>
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari lowongan..."
                aria-label="Cari lowongan"
                className="min-h-[44px] w-full rounded-full border border-slate-200 bg-slate-50 pr-4 pl-10 text-xs font-medium text-slate-800 outline-none transition focus:border-[#09198F] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400 dark:focus:bg-slate-800"
              />
            </div>
          </div>

          <div className="notif-tabs-scroll flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {STATUS_FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setStatusFilter(option.value);
                  setPage(1);
                }}
                className={cn(
                  "min-h-[42px] shrink-0 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition sm:min-h-[38px] sm:px-4",
                  statusFilter === option.value
                    ? "bg-[#09198F] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="mt-6">
            <LoadingStateCard title="Memuat daftar lowongan" rows={4} />
          </div>
        ) : isError ? (
          <div className="mt-6">
            <ErrorStateCard
              title="Gagal memuat daftar lowongan"
              message={getApiErrorMessage(
                error,
                "Terjadi kendala saat mengambil daftar lowongan magang.",
              )}
              onRetry={() => void refetch()}
            />
          </div>
        ) : items.length === 0 ? (
          <div className="mt-6">
            <EmptyStateCard
              title="Belum ada lowongan"
              description="Belum ada lowongan yang sesuai dengan pencarian atau filter status yang dipilih."
            />
          </div>
        ) : (
          <>
            <div className="mt-5 space-y-3 md:hidden">
              {items.map((item) => {
                const statusBadge = STATUS_BADGE_MAP[item.statusLowongan];
                const isDosen = item.sumberLowongan === "BINAAN_DOSEN";

                return (
                  <article
                    key={`mobile-${item.id}`}
                    className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex items-start gap-3">
                      <CompanyLogoBox
                        companyName={item.namaInstansi}
                        logoUrl={item.logoUrl}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold leading-snug text-brand-ink dark:text-slate-100">
                          {item.judulLowongan}
                        </p>
                        <p className="mt-0.5 text-xs text-brand-muted dark:text-slate-400">
                          {item.namaInstansi} · {item.lokasiModeKerja}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <StatusBadge tone={statusBadge.tone}>
                        {statusBadge.label}
                      </StatusBadge>
                      <StatusBadge tone={isDosen ? "gold" : "neutral"}>
                        {isDosen ? "Tawaran Dosen" : "Mitra Kampus"}
                      </StatusBadge>
                      <span className="ml-auto text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {formatDate(item.tanggalPublikasi ?? item.createdAt)}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3 dark:border-slate-700/70">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.posterUrl ? (
                          <button
                            type="button"
                            onClick={() => handleOpenPosterPreview(item)}
                            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-[#09198F] transition hover:bg-indigo-100 dark:bg-blue-950/60 dark:text-blue-300"
                          >
                            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Poster</span>
                          </button>
                        ) : null}
                        {item.tautanPendaftaran ? (
                          <a
                            href={item.tautanPendaftaran}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Tautan</span>
                          </a>
                        ) : null}
                      </div>

                      <div className="ml-auto flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onEditLowongan(item.id)}
                          aria-label={`Edit ${item.judulLowongan}`}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#09198F] transition hover:border-[#09198F] hover:bg-[#EEF2FF] dark:border-slate-700 dark:bg-slate-900 dark:text-blue-400"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingTarget(item)}
                          aria-label={`Hapus ${item.judulLowongan}`}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-white px-3.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:border-rose-800/70 dark:bg-slate-900 dark:text-rose-400"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <ResponsiveTableScroll className="mt-5 hidden md:block">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead>
                  <tr className="bg-brand-soft text-[11px] font-semibold text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                    <th className="rounded-l-2xl px-4 py-3">Lowongan</th>
                    <th className="px-4 py-3">Sumber</th>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Lampiran</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="rounded-r-2xl px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {items.map((item) => {
                    const statusBadge = STATUS_BADGE_MAP[item.statusLowongan];
                    const isDosen = item.sumberLowongan === "BINAAN_DOSEN";

                    return (
                      <tr
                        key={item.id}
                        className="transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-800/60"
                      >
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <CompanyLogoBox
                              companyName={item.namaInstansi}
                              logoUrl={item.logoUrl}
                              size="sm"
                            />
                            <div>
                              <p className="text-sm font-bold text-brand-ink dark:text-slate-100">
                                {item.judulLowongan}
                              </p>
                              <p className="text-xs text-brand-muted dark:text-slate-400">
                                {item.namaInstansi} · {item.lokasiModeKerja}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4">
                          <StatusBadge tone={isDosen ? "gold" : "neutral"}>
                            {isDosen ? "Tawaran Dosen" : "Mitra Kampus"}
                          </StatusBadge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-xs font-medium text-slate-600 dark:text-slate-300">
                          {formatDate(
                            item.tanggalPublikasi ?? item.createdAt,
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {item.posterUrl || item.tautanPendaftaran ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {item.posterUrl ? (
                                <button
                                  type="button"
                                  onClick={() => handleOpenPosterPreview(item)}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-[#09198F] transition hover:bg-indigo-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60"
                                >
                                  <ImageIcon className="h-3 w-3" aria-hidden="true" />
                                  <span>Poster</span>
                                </button>
                              ) : null}
                              {item.tautanPendaftaran ? (
                                <a
                                  href={item.tautanPendaftaran}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                                >
                                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  <span>Tautan</span>
                                </a>
                              ) : null}
                            </div>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500">
                              Detail saja
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4">
                          <StatusBadge tone={statusBadge.tone}>
                            {statusBadge.label}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => onEditLowongan(item.id)}
                              aria-label={`Edit ${item.judulLowongan}`}
                              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-[#09198F] transition hover:border-[#09198F] hover:bg-[#EEF2FF] dark:border-slate-700 dark:text-blue-400 dark:hover:border-blue-400 dark:hover:bg-blue-950/60"
                            >
                              <svg
                                viewBox="0 0 24 24"
                                className="h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={1.9}
                                aria-hidden="true"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"
                                />
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"
                                />
                              </svg>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingTarget(item)}
                              aria-label={`Hapus ${item.judulLowongan}`}
                              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-rose-600 transition hover:border-rose-300 hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:border-rose-700 dark:hover:bg-rose-950/60"
                            >
                              <svg
                                viewBox="0 0 24 24"
                                className="h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={1.9}
                                aria-hidden="true"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z"
                                />
                              </svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </ResponsiveTableScroll>

            {pagination && pagination.totalPages > 1 ? (
              <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:text-slate-400">
                <span>
                  Halaman {pagination.page} dari {pagination.totalPages} (
                  {pagination.totalItems} lowongan)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    className="min-h-[44px] flex-1 rounded-full border border-slate-200 px-4 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[40px] sm:flex-none dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPage((prev) => prev + 1)}
                    className="min-h-[44px] flex-1 rounded-full border border-slate-200 px-4 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[40px] sm:flex-none dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Berikutnya
                  </button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deletingTarget)}
        title="Hapus lowongan magang?"
        description={
          deletingTarget
            ? `Lowongan "${deletingTarget.judulLowongan}" dari ${deletingTarget.namaInstansi} akan dihapus dari daftar.`
            : ""
        }
        confirmLabel="Ya, hapus"
        cancelLabel="Batal"
        tone="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
        onClose={() => setDeletingTarget(null)}
      />
      <FilePreviewModal
        file={previewPoster}
        onClose={() => setPreviewPoster(null)}
      />
    </section>
  );
}
