"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock, FileText, Pencil } from "lucide-react";
import { PanduanCatatanEditModal } from "@/features/berkas-akhirs/components/panduan-catatan-edit-modal";
import { usePanduanBerkasQuery } from "@/features/berkas-akhirs/hooks/use-berkas-akhirs";
import { DEFAULT_PANDUAN_BERKAS } from "@/features/berkas-akhirs/schemas/panduan-berkas.schema";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/uis/page-state";
import { KpiStatCard } from "@/components/uis/kpi-stat-card";
import { ResponsiveTableScroll } from "@/components/uis/responsive-table-scroll";
import { StatusBadge } from "@/components/uis/status-badge";
import { SkAutomationModal } from "@/features/pendataans/components/sk-automation-modal";
import { VerifikasiPendataanDetailModal } from "@/features/pendataans/components/verifikasi-pendataan-detail-modal";
import { useRekapPendataansQuery } from "@/features/pendataans/hooks/use-pendataans";
import type { RekapPendataanRowDto } from "@/features/pendataans/types/pendataan.type";
import { getApiErrorMessage } from "@/libs/axios";
import { cn } from "@/utils/cn";

interface VerifikasiPendataanViewProps {
  canApproveSk?: boolean;
}

type StatusFilter = "ALL" | "MENUNGGU" | "TERVERIFIKASI" | "PERLU_REVISI";

const STATUS_FILTERS: ReadonlyArray<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "Semua" },
  { value: "MENUNGGU", label: "Menunggu" },
  { value: "TERVERIFIKASI", label: "Terverifikasi" },
  { value: "PERLU_REVISI", label: "Perlu revisi" },
];

const STATUS_BADGE_MAP: Record<
  RekapPendataanRowDto["statusPendataan"],
  { label: string; tone: "neutral" | "warning" | "danger" | "success" }
> = {
  DRAF: { label: "Draf", tone: "neutral" },
  MENUNGGU: { label: "Menunggu", tone: "warning" },
  PERLU_REVISI: { label: "Perlu revisi", tone: "danger" },
  TERVERIFIKASI: { label: "Terverifikasi", tone: "success" },
};

const PROGRAM_LABEL_MAP: Record<
  RekapPendataanRowDto["jenisProgram"],
  string
> = {
  MSIB: "MSIB",
  MM: "Magang Industri",
  SI: "Studi Independen",
  PMM: "PMM",
  KM: "Kampus Mengajar",
  IISMA: "IISMA",
  WMK: "Wirausaha",
  PM: "Proyek Mandiri",
  RISET: "Riset",
};

export function VerifikasiPendataanView({
  canApproveSk: _canApproveSk = true,
}: VerifikasiPendataanViewProps) {
  void _canApproveSk;
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [skModalOpen, setSkModalOpen] = useState(false);
  const [panduanModalOpen, setPanduanModalOpen] = useState(false);
  const { data: panduanData } = usePanduanBerkasQuery();
  const [detailPendataanId, setDetailPendataanId] = useState<string | null>(
    null,
  );
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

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
      limit: 15,
    }),
    [debouncedSearch, statusFilter, page],
  );

  const { data, isLoading, isError, error, refetch } =
    useRekapPendataansQuery(queryParams);

  const stats = data?.stats ?? {
    menungguVerifikasi: 0,
    pendataanAktif: 0,
    skBelumDisahkan: 0,
    kelengkapanBerkasPersen: 0,
  };
  const items = data?.items ?? [];
  const pagination = data?.pagination;

  const handleOpenSkModal = () => {
    setSkModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <h1 className="font-heading text-[22px] font-medium tracking-tight text-slate-900 sm:text-[26px] md:text-[28px] dark:text-white">
            Verifikasi &amp; Penilaian
          </h1>
          <p className="mt-0.5 text-[13.5px] text-slate-500 dark:text-slate-400">
            Kelola verifikasi pendataan, pencatatan dokumen SK kampus, dan hasil
            evaluasi.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center xl:shrink-0">
          <button
            type="button"
            onClick={() => setPanduanModalOpen(true)}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full border border-[#EAEEF8] bg-white px-4 text-xs font-semibold text-[#14213D] transition hover:border-[#09198F] hover:text-[#09198F] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-blue-400 dark:hover:text-blue-400"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit Catatan Berkas</span>
          </button>

          <button
            type="button"
            onClick={handleOpenSkModal}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#09198F] px-5 text-xs font-semibold text-white shadow-nav-active transition hover:bg-[#071474]"
          >
            <img
              src="/assets/icons/verifikasi/sk-sparkles.svg"
              alt=""
              className="h-4 w-4 object-contain"
              aria-hidden="true"
            />
            <span>Otomatisasi Generasi SK</span>
          </button>
        </div>
      </div>

      {feedback ? (
        <div
          role="status"
          className={cn(
            "rounded-2xl border px-4 py-3 text-sm font-medium",
            feedback.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300",
          )}
        >
          {feedback.text}
        </div>
      ) : null}

      {isLoading ? (
        <LoadingStateCard title="Memuat rekap pendataan mahasiswa" rows={5} />
      ) : isError ? (
        <ErrorStateCard
          title="Gagal memuat rekap pendataan"
          message={getApiErrorMessage(
            error,
            "Terjadi kendala saat mengambil data verifikasi pendataan mahasiswa.",
          )}
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <section
            aria-label="Ringkasan statistik verifikasi"
            className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
          >
            <KpiStatCard
              value={stats.menungguVerifikasi}
              label="Menunggu verifikasi"
              icon={<Clock className="h-[22px] w-[22px]" strokeWidth={1.85} aria-hidden="true" />}
            />
            <KpiStatCard
              value={stats.pendataanAktif}
              label="Pendataan aktif"
              icon={
                <img
                  src="/assets/icons/verifikasi/pendataan-aktif.svg"
                  alt=""
                  className="h-[22px] w-[22px] object-contain"
                  aria-hidden="true"
                />
              }
            />
            <KpiStatCard
              value={stats.skBelumDisahkan}
              label="SK belum disahkan"
              icon={<FileText className="h-[22px] w-[22px]" strokeWidth={1.85} aria-hidden="true" />}
            />
            <KpiStatCard
              value={`${stats.kelengkapanBerkasPersen}%`}
              label="Kelengkapan berkas"
              icon={
                <img
                  src="/assets/icons/verifikasi/kelengkapan-berkas.svg"
                  alt=""
                  className="h-[22px] w-[22px] object-contain"
                  aria-hidden="true"
                />
              }
            />
          </section>

          <section className="rounded-[24px] border border-brand-border/75 bg-white p-4 shadow-card sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-heading text-lg font-medium text-brand-ink dark:text-slate-100">
                    Rekap Pendataan Mahasiswa
                  </h2>
                  <p className="mt-0.5 text-xs text-brand-muted dark:text-slate-400">
                    {data?.semester
                      ? `Semester ${data.semester.namaSemester}`
                      : "Semester aktif"}
                  </p>
                </div>

                <div className="relative w-full shrink-0 sm:w-64">
                  <img
                    src="/assets/icons/verifikasi/search.svg"
                    alt=""
                    className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 object-contain dark:invert"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Cari mahasiswa"
                    aria-label="Cari mahasiswa"
                    className="min-h-[44px] w-full rounded-full border border-[#E7EBF6] bg-white pr-4 pl-10 text-base font-bold text-[#14213D] placeholder:text-[#14213D] outline-none transition focus:border-[#09198F] sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-500"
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

            {items.length === 0 ? (
              <div className="mt-6">
                <EmptyStateCard
                  title="Belum ada data pendataan mahasiswa"
                  description="Belum ada pengajuan pendataan yang sesuai dengan pencarian atau filter status yang dipilih."
                />
              </div>
            ) : (
              <>
                <div className="mt-5 space-y-3 md:hidden">
                  {items.map((item) => {
                    const statusBadge = STATUS_BADGE_MAP[item.statusPendataan];

                    return (
                      <article
                        key={`mobile-${item.id}`}
                        className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-brand-ink dark:text-slate-100">
                              {item.mahasiswa.nama}
                            </p>
                            <p className="text-xs text-brand-muted dark:text-slate-400">
                              {item.mahasiswa.nim}
                            </p>
                          </div>
                          <StatusBadge tone={statusBadge.tone} className="shrink-0">
                            {statusBadge.label}
                          </StatusBadge>
                        </div>

                        <dl className="mt-3 space-y-1.5 text-xs">
                          <div className="flex justify-between gap-3">
                            <dt className="shrink-0 text-slate-500 dark:text-slate-400">
                              Instansi
                            </dt>
                            <dd className="min-w-0 text-right font-semibold text-brand-ink dark:text-slate-100">
                              {item.namaInstansi}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-3">
                            <dt className="shrink-0 text-slate-500 dark:text-slate-400">
                              Program
                            </dt>
                            <dd className="min-w-0 text-right font-medium text-slate-700 dark:text-slate-300">
                              {PROGRAM_LABEL_MAP[item.jenisProgram]}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-3">
                            <dt className="shrink-0 text-slate-500 dark:text-slate-400">
                              Dosen UPI
                            </dt>
                            <dd className="min-w-0 text-right font-medium text-slate-700 dark:text-slate-300">
                              {item.dosenPembimbing.namaBergelar}
                            </dd>
                          </div>
                        </dl>

                        <button
                          type="button"
                          onClick={() => setDetailPendataanId(item.id)}
                          className="mt-3.5 inline-flex min-h-[42px] w-full items-center justify-center rounded-full border border-[#09198F]/25 bg-white px-4 text-xs font-bold text-[#09198F] transition hover:bg-[#EEF2FF] dark:border-blue-500/30 dark:bg-slate-900 dark:text-blue-400 dark:hover:bg-blue-950/50"
                        >
                          Lihat Detail &amp; Verifikasi
                        </button>
                      </article>
                    );
                  })}
                </div>

                <ResponsiveTableScroll className="mt-5 hidden md:block">
                  <table className="w-full min-w-[900px] border-collapse text-left">
                    <thead>
                      <tr className="bg-brand-soft text-[11px] font-semibold text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                        <th className="rounded-l-2xl px-4 py-3">Mahasiswa</th>
                        <th className="px-4 py-3">Instansi</th>
                        <th className="px-4 py-3">Program</th>
                        <th className="px-4 py-3">Dosen pembimbing UPI</th>
                        <th className="px-4 py-3">Pembimbing Lapangan</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="rounded-r-2xl px-4 py-3 text-right">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {items.map((item) => {
                        const statusBadge =
                          STATUS_BADGE_MAP[item.statusPendataan];

                        return (
                          <tr
                            key={item.id}
                            className="transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-800/50"
                          >
                            <td className="px-4 py-4">
                              <p className="text-sm font-bold text-brand-ink dark:text-slate-100">
                                {item.mahasiswa.nama}
                              </p>
                              <p className="text-xs text-brand-muted dark:text-slate-400">
                                {item.mahasiswa.nim}
                              </p>
                            </td>
                            <td className="px-4 py-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                              {item.namaInstansi}
                            </td>
                            <td className="px-4 py-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                              {PROGRAM_LABEL_MAP[item.jenisProgram]}
                            </td>
                            <td className="px-4 py-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                              {item.dosenPembimbing.namaBergelar}
                            </td>
                            <td className="px-4 py-4 text-xs font-semibold text-brand-ink dark:text-slate-100">
                              {item.pembimbingLapangan || "-"}
                            </td>
                            <td className="px-4 py-4">
                              <StatusBadge tone={statusBadge.tone}>
                                {statusBadge.label}
                              </StatusBadge>
                            </td>
                            <td className="px-4 py-4 text-right">
                              <button
                                type="button"
                                onClick={() => setDetailPendataanId(item.id)}
                                aria-label={`Lihat detail pendataan ${item.mahasiswa.nama}`}
                                className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[#E7EBF6] bg-white transition hover:border-[#09198F] dark:border-slate-700 dark:bg-slate-800 dark:hover:border-blue-400"
                              >
                                <img
                                  src="/assets/icons/verifikasi/detail-dots.svg"
                                  alt=""
                                  className="h-[18px] w-[18px] object-contain dark:invert"
                                  aria-hidden="true"
                                />
                              </button>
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
                      {pagination.totalItems} mahasiswa)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={pagination.page <= 1}
                        onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                        className="min-h-[40px] rounded-full border border-slate-200 px-4 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        Sebelumnya
                      </button>
                      <button
                        type="button"
                        disabled={pagination.page >= pagination.totalPages}
                        onClick={() => setPage((prev) => prev + 1)}
                        className="min-h-[40px] rounded-full border border-slate-200 px-4 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        Berikutnya
                      </button>
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </section>
        </>
      )}

      <SkAutomationModal
        isOpen={skModalOpen}
        semesterId={data?.semester.id}
        semesterLabel={data?.semester.namaSemester}
        onClose={() => setSkModalOpen(false)}
      />

      <VerifikasiPendataanDetailModal
        pendataanId={detailPendataanId}
        onClose={() => setDetailPendataanId(null)}
        onSuccessMessage={(text) =>
          setFeedback({
            tone: "success",
            text,
          })
        }
      />

      {panduanModalOpen ? (
        <PanduanCatatanEditModal
          isOpen={panduanModalOpen}
          initialData={panduanData ?? DEFAULT_PANDUAN_BERKAS}
          onClose={() => setPanduanModalOpen(false)}
          onSaved={() =>
            setFeedback({
              tone: "success",
              text: "Catatan panduan berkas akhir berhasil diperbarui.",
            })
          }
        />
      ) : null}
    </div>
  );
}
