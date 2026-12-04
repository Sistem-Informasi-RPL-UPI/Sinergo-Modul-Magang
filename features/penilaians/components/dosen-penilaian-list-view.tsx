"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/uis/page-state";
import { StatusBadge } from "@/components/uis/status-badge";
import { KelolaRubrikModal } from "@/features/penilaians/components/kelola-rubrik-modal";
import { usePenilaiansQuery } from "@/features/penilaians/hooks/use-penilaians";
import type { PenilaianApplicantRowDto } from "@/features/penilaians/types/penilaian.type";
import { getApiErrorMessage } from "@/libs/axios";
import { cn } from "@/utils/cn";

type FilterStatus = "ALL" | "BELUM_DINILAI" | "DRAF" | "DIPUBLIKASIKAN";

const STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: FilterStatus;
  label: string;
}> = [
  { value: "ALL", label: "Semua" },
  { value: "BELUM_DINILAI", label: "Belum dinilai" },
  { value: "DRAF", label: "Draf nilai" },
  { value: "DIPUBLIKASIKAN", label: "Dipublikasikan" },
];

const KESESUAIAN_BADGE_MAP: Record<
  PenilaianApplicantRowDto["tingkatKesesuaian"],
  { label: string; tone: "success" | "info" }
> = {
  SANGAT_SESUAI: { label: "Sangat sesuai", tone: "success" },
  SESUAI: { label: "Sesuai", tone: "info" },
};

const PENILAIAN_STATUS_BADGE_MAP: Record<
  PenilaianApplicantRowDto["statusPenilaian"],
  { label: string; tone: "danger" | "warning" | "success" }
> = {
  BELUM_DINILAI: { label: "Belum dinilai", tone: "danger" },
  DRAF: { label: "Draf nilai", tone: "warning" },
  DIPUBLIKASIKAN: { label: "Dipublikasikan", tone: "success" },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "MH";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function DosenPenilaianListView() {
  const [selectedMkId, setSelectedMkId] = useState<string | undefined>(
    undefined,
  );
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [rubrikModalMkId, setRubrikModalMkId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryParams = useMemo(
    () => ({
      matakuliahId: selectedMkId,
      status: statusFilter === "ALL" ? undefined : statusFilter,
      q: debouncedSearch || undefined,
      page,
      limit: 15,
    }),
    [selectedMkId, statusFilter, debouncedSearch, page],
  );

  const { data, isLoading, isError, error, refetch } =
    usePenilaiansQuery(queryParams);

  const mkAktif = data?.mkAktif ?? null;
  const daftarMkDiampu = data?.daftarMkDiampu ?? [];
  const stats = data?.stats ?? {
    pengajuanMahasiswa: 0,
    belumDinilai: 0,
    drafPenilaian: 0,
    nilaiDipublikasikan: 0,
  };
  const items = data?.items ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[28px] font-extrabold tracking-[-0.02em] text-brand-ink dark:text-slate-100">
          Verifikasi &amp; Penilaian
        </h1>
        <p className="mt-0.5 text-[13.5px] text-brand-muted dark:text-slate-400">
          Kelola verifikasi pendataan, dokumen SK, dan hasil evaluasi.
        </p>
      </div>

      {isLoading ? (
        <LoadingStateCard title="Memuat daftar mahasiswa pengaju konversi" rows={5} />
      ) : isError ? (
        <ErrorStateCard
          title="Gagal memuat data penilaian"
          message={getApiErrorMessage(
            error,
            "Terjadi kendala saat mengambil daftar mahasiswa pengaju konversi.",
          )}
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <section className="relative overflow-hidden rounded-[24px] bg-gradient-to-r from-[#09198F] via-[#1728A8] to-[#2335C6] p-6 text-white shadow-card">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FDB813] text-[#09198F] shadow-sm">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-7 w-7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.9}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-[11px] font-bold tracking-[0.08em] text-white/75 uppercase">
                    Mata Kuliah yang Diampu
                  </p>
                  <h2 className="mt-0.5 text-xl font-extrabold tracking-tight sm:text-2xl">
                    {mkAktif
                      ? `${mkAktif.kodeMk} · ${mkAktif.namaMk}`
                      : "Belum ada mata kuliah yang diampu"}
                  </h2>
                  <p className="mt-0.5 text-xs text-white/80">
                    {mkAktif
                      ? `${mkAktif.sks} SKS · Konversi kegiatan MBKM`
                      : "Hubungi Kaprodi atau Admin untuk penetapan mata kuliah pengampu."}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {mkAktif ? (
                  <button
                    type="button"
                    onClick={() => setRubrikModalMkId(mkAktif.id)}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-white px-4 text-xs font-bold text-[#09198F] shadow-xs transition hover:bg-slate-100"
                  >
                    Kelola Rubrik MK
                  </button>
                ) : null}

                {daftarMkDiampu.length > 1 ? (
                  <div>
                    <label htmlFor="mk-selector" className="sr-only">
                      Pilih mata kuliah yang diampu
                    </label>
                    <select
                      id="mk-selector"
                      value={mkAktif?.id ?? ""}
                      onChange={(event) => {
                        setSelectedMkId(event.target.value || undefined);
                        setPage(1);
                      }}
                      className="min-h-[44px] rounded-xl border border-white/25 bg-white/15 px-3.5 text-sm font-semibold text-white backdrop-blur-xs outline-none focus:border-white"
                    >
                      {daftarMkDiampu.map((mk) => (
                        <option
                          key={mk.id}
                          value={mk.id}
                          className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                        >
                          {mk.kodeMk} · {mk.namaMk}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}
              </div>
            </div>
          </section>

          <section
            aria-label="Ringkasan statistik penilaian"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <div className="flex items-center gap-3.5 rounded-[20px] border border-brand-border/75 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#09198F] dark:bg-blue-950/60 dark:text-blue-400">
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
                <p className="text-2xl font-extrabold text-brand-ink tabular-nums dark:text-slate-100">
                  {stats.pengajuanMahasiswa}
                </p>
                <p className="text-xs font-medium text-brand-muted dark:text-slate-400">
                  Pengajuan mahasiswa
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-[20px] border border-brand-border/75 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#09198F] dark:bg-blue-950/60 dark:text-blue-400">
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
                <p className="text-2xl font-extrabold text-brand-ink tabular-nums dark:text-slate-100">
                  {stats.belumDinilai}
                </p>
                <p className="text-xs font-medium text-brand-muted dark:text-slate-400">
                  Belum dinilai
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-[20px] border border-brand-border/75 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#09198F] dark:bg-blue-950/60 dark:text-blue-400">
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
                <p className="text-2xl font-extrabold text-brand-ink tabular-nums dark:text-slate-100">
                  {stats.drafPenilaian}
                </p>
                <p className="text-xs font-medium text-brand-muted dark:text-slate-400">
                  Draf penilaian
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-[20px] border border-brand-border/75 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#09198F] dark:bg-blue-950/60 dark:text-blue-400">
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
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-brand-ink tabular-nums dark:text-slate-100">
                  {stats.nilaiDipublikasikan}
                </p>
                <p className="text-xs font-medium text-brand-muted dark:text-slate-400">
                  Nilai dipublikasikan
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-[24px] border border-brand-border/75 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-heading text-lg font-bold text-brand-ink dark:text-slate-100">
                    Mahasiswa Pengaju Konversi
                  </h2>
                  <p className="mt-0.5 text-xs text-brand-muted dark:text-slate-400">
                    Mahasiswa dengan aktivitas MBKM yang relevan dengan{" "}
                    {mkAktif?.namaMk ?? "mata kuliah yang diampu"}.
                  </p>
                </div>

                <div className="relative w-full sm:w-64 shrink-0">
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
                    placeholder="Cari mahasiswa..."
                    aria-label="Cari mahasiswa"
                    className="min-h-[44px] w-full rounded-full border border-slate-200 bg-slate-50 pr-4 pl-10 text-xs font-medium text-slate-800 outline-none transition focus:border-[#09198F] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400 dark:focus:bg-slate-800"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {STATUS_FILTER_OPTIONS.map((option) => (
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
                  title="Belum ada pengajuan konversi"
                  description="Belum ada mahasiswa yang mengajukan konversi untuk mata kuliah atau filter yang dipilih."
                />
              </div>
            ) : (
              <>
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full min-w-[720px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                        <th className="rounded-l-xl px-4 py-3">Mahasiswa</th>
                        <th className="px-4 py-3">Tempat &amp; posisi MBKM</th>
                        <th className="px-4 py-3">Kesesuaian</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="rounded-r-xl px-4 py-3 text-right">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {items.map((item) => {
                        const kesesuaian =
                          KESESUAIAN_BADGE_MAP[item.tingkatKesesuaian];
                        const status =
                          PENILAIAN_STATUS_BADGE_MAP[item.statusPenilaian];

                        return (
                          <tr
                            key={item.konversiId}
                            className="transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                          >
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#09198F] text-xs font-bold text-white">
                                  {getInitials(item.mahasiswa.nama)}
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-brand-ink dark:text-slate-100">
                                    {item.mahasiswa.nama}
                                  </p>
                                  <p className="text-xs text-brand-muted dark:text-slate-400">
                                    {item.mahasiswa.nim} · {item.mahasiswa.prodi}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <p className="text-sm font-semibold text-brand-ink dark:text-slate-100">
                                {item.namaInstansi}
                              </p>
                              <p className="text-xs text-brand-muted dark:text-slate-400">
                                {item.posisi}
                              </p>
                            </td>
                            <td className="px-4 py-4">
                              <StatusBadge tone={kesesuaian.tone}>
                                {kesesuaian.label}
                              </StatusBadge>
                            </td>
                            <td className="px-4 py-4">
                              <StatusBadge tone={status.tone}>
                                {status.label}
                              </StatusBadge>
                            </td>
                            <td className="px-4 py-4 text-right">
                              <Link
                                href={`/dosen/penilaian/${item.konversiId}`}
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-brand-ink transition hover:border-[#09198F] hover:text-[#09198F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-blue-400 dark:hover:text-blue-400"
                              >
                                <span>Lihat detail</span>
                                <span aria-hidden="true">&gt;</span>
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {pagination && pagination.totalPages > 1 ? (
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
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

      <KelolaRubrikModal
        matakuliahId={rubrikModalMkId}
        onClose={() => setRubrikModalMkId(null)}
      />
    </div>
  );
}
