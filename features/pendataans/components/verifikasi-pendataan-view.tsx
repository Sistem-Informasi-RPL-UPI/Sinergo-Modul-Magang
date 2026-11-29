"use client";

import { useEffect, useMemo, useState } from "react";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/uis/page-state";
import { StatusBadge } from "@/components/uis/status-badge";
import { useMasterDosensQuery } from "@/features/masters/hooks/use-masters";
import { SkAutomationModal } from "@/features/pendataans/components/sk-automation-modal";
import { VerifikasiPendataanDetailModal } from "@/features/pendataans/components/verifikasi-pendataan-detail-modal";
import { useRekapPendataansQuery } from "@/features/pendataans/hooks/use-pendataans";
import { usePlotDosenKunjungMutation } from "@/features/pendataans/hooks/use-sks";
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
  canApproveSk = true,
}: VerifikasiPendataanViewProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [skModalOpen, setSkModalOpen] = useState(false);
  const [detailPendataanId, setDetailPendataanId] = useState<string | null>(
    null,
  );
  const [plottingId, setPlottingId] = useState<string | null>(null);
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
  const { data: dosensData } = useMasterDosensQuery();
  const plotDosenMutation = usePlotDosenKunjungMutation();

  const stats = data?.stats ?? {
    menungguVerifikasi: 0,
    pendataanAktif: 0,
    skBelumDisahkan: 0,
    kelengkapanBerkasPersen: 0,
  };
  const items = data?.items ?? [];
  const pagination = data?.pagination;
  const dosens = dosensData?.items ?? [];

  const handlePlotDosen = async (pendataanId: string, dosenKunjungId: string) => {
    setFeedback(null);
    setPlottingId(pendataanId);
    try {
      await plotDosenMutation.mutateAsync({
        pendataanId,
        payload: {
          dosenKunjungId: dosenKunjungId || null,
        },
      });
      setFeedback({
        tone: "success",
        text: dosenKunjungId
          ? "Pembimbing lapangan / dosen kunjung berhasil diperbarui."
          : "Pembimbing lapangan berhasil dikosongkan.",
      });
    } catch (err) {
      setFeedback({
        tone: "error",
        text: getApiErrorMessage(err, "Gagal menetapkan pembimbing lapangan."),
      });
    } finally {
      setPlottingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-[28px] font-extrabold tracking-[-0.02em] text-brand-ink">
            Verifikasi &amp; Penilaian
          </h1>
          <p className="mt-0.5 text-[13.5px] text-brand-muted">
            Kelola verifikasi pendataan, dokumen SK, dan hasil evaluasi.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSkModalOpen(true)}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#09198F] px-5 text-xs font-semibold text-white shadow-nav-active transition hover:bg-[#071474]"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z"
            />
          </svg>
          <span>Otomatisasi Generasi SK</span>
        </button>
      </div>

      {feedback ? (
        <div
          role="status"
          className={cn(
            "rounded-2xl border px-4 py-3 text-sm font-medium",
            feedback.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800",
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
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <div className="flex items-center gap-3.5 rounded-[20px] border border-brand-border/75 bg-white p-4 shadow-card">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#09198F]">
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.9}
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 7v5l3 2"
                  />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-brand-ink tabular-nums">
                  {stats.menungguVerifikasi}
                </p>
                <p className="text-xs font-medium text-brand-muted">
                  Menunggu verifikasi
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-[20px] border border-brand-border/75 bg-white p-4 shadow-card">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#09198F]">
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.9}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 7a4 4 0 100 8 4 4 0 000-8zm14 14v-2a4 4 0 00-3-3.87m-4-12a4 4 0 010 7.75"
                  />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-brand-ink tabular-nums">
                  {stats.pendataanAktif}
                </p>
                <p className="text-xs font-medium text-brand-muted">
                  Pendataan aktif
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-[20px] border border-brand-border/75 bg-white p-4 shadow-card">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#09198F]">
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.9}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M14 2v6h6M8 13h8M8 17h5"
                  />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-brand-ink tabular-nums">
                  {stats.skBelumDisahkan}
                </p>
                <p className="text-xs font-medium text-brand-muted">
                  SK belum disahkan
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-[20px] border border-brand-border/75 bg-white p-4 shadow-card">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#09198F]">
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.9}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12l2 2 4-4m5 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-brand-ink tabular-nums">
                  {stats.kelengkapanBerkasPersen}%
                </p>
                <p className="text-xs font-medium text-brand-muted">
                  Kelengkapan berkas
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-[24px] border border-brand-border/75 bg-white p-6 shadow-card">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-heading text-lg font-bold text-brand-ink">
                    Rekap Pendataan Mahasiswa
                  </h2>
                  <p className="mt-0.5 text-xs text-brand-muted">
                    {data?.semester
                      ? `Semester ${data.semester.namaSemester}`
                      : "Semester aktif"}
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
                    placeholder="Cari mahasiswa"
                    aria-label="Cari mahasiswa"
                    className="min-h-[44px] w-full rounded-full border border-slate-200 bg-slate-50 pr-4 pl-10 text-xs font-medium text-slate-800 outline-none transition focus:border-[#09198F] focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {STATUS_FILTERS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      setStatusFilter(option.value);
                      setPage(1);
                    }}
                    className={cn(
                      "min-h-[38px] whitespace-nowrap rounded-full px-4 text-xs font-semibold transition",
                      statusFilter === option.value
                        ? "bg-[#09198F] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200",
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
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full min-w-[900px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                        <th className="rounded-l-xl px-4 py-3">Mahasiswa</th>
                        <th className="px-4 py-3">Instansi</th>
                        <th className="px-4 py-3">Program</th>
                        <th className="px-4 py-3">Dosen pembimbing UPI</th>
                        <th className="px-4 py-3">Pembimbing Lapangan</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="rounded-r-xl px-4 py-3 text-right">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {items.map((item) => {
                        const statusBadge =
                          STATUS_BADGE_MAP[item.statusPendataan];

                        return (
                          <tr
                            key={item.id}
                            className="transition-colors hover:bg-slate-50/60"
                          >
                            <td className="px-4 py-4">
                              <p className="text-sm font-bold text-brand-ink">
                                {item.mahasiswa.nama}
                              </p>
                              <p className="text-xs text-brand-muted">
                                {item.mahasiswa.nim}
                              </p>
                            </td>
                            <td className="px-4 py-4 text-xs font-medium text-slate-700">
                              {item.namaInstansi}
                            </td>
                            <td className="px-4 py-4 text-xs font-medium text-slate-700">
                              {PROGRAM_LABEL_MAP[item.jenisProgram]}
                            </td>
                            <td className="px-4 py-4 text-xs font-medium text-slate-700">
                              {item.dosenPembimbing.namaBergelar}
                            </td>
                            <td className="px-4 py-4">
                              <select
                                aria-label={`Pembimbing lapangan untuk ${item.mahasiswa.nama}`}
                                value={item.dosenKunjung?.id ?? ""}
                                disabled={plottingId === item.id}
                                onChange={(event) => {
                                  void handlePlotDosen(
                                    item.id,
                                    event.target.value,
                                  );
                                }}
                                className="min-h-[40px] w-full max-w-[200px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 outline-none transition focus:border-[#09198F] disabled:opacity-60"
                              >
                                <option value="">Pilih dosen</option>
                                {dosens.map((dosen) => (
                                  <option key={dosen.id} value={dosen.id}>
                                    {dosen.namaBergelar}
                                  </option>
                                ))}
                              </select>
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
                                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-sm font-bold text-slate-700 transition hover:border-[#09198F] hover:text-[#09198F]"
                              >
                                &bull;&bull;&bull;
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {pagination && pagination.totalPages > 1 ? (
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-600">
                    <span>
                      Halaman {pagination.page} dari {pagination.totalPages} (
                      {pagination.totalItems} mahasiswa)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={pagination.page <= 1}
                        onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                        className="min-h-[40px] rounded-full border border-slate-200 px-4 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Sebelumnya
                      </button>
                      <button
                        type="button"
                        disabled={pagination.page >= pagination.totalPages}
                        onClick={() => setPage((prev) => prev + 1)}
                        className="min-h-[40px] rounded-full border border-slate-200 px-4 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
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
        canApproveSk={canApproveSk}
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
    </div>
  );
}
