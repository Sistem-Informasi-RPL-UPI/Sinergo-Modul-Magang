"use client";

import { FileSpreadsheet, Info, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ConfirmDialog } from "@/components/uis/confirm-dialog";
import { CustomSelect } from "@/components/uis/custom-select";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/uis/page-state";
import { KpiStatCard } from "@/components/uis/kpi-stat-card";
import { ResponsiveTableScroll } from "@/components/uis/responsive-table-scroll";
import { StatusBadge } from "@/components/uis/status-badge";
import { DosenPenilaianDrawer } from "@/features/penilaians/components/dosen-penilaian-drawer";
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

interface DosenPenilaianListViewProps {
  initialKonversiId?: string | null;
}

export function DosenPenilaianListView({
  initialKonversiId = null,
}: DosenPenilaianListViewProps) {
  const [selectedMkId, setSelectedMkId] = useState<string | undefined>(
    undefined,
  );
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("ALL");
  const [angkatanFilter, setAngkatanFilter] = useState<string>("");
  const [startDateFilter, setStartDateFilter] = useState<string>("");
  const [endDateFilter, setEndDateFilter] = useState<string>("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [activeKonversiId, setActiveKonversiId] = useState<string | null>(
    initialKonversiId,
  );
  const [rubrikModalMkId, setRubrikModalMkId] = useState<string | null>(null);
  const [exportConfirmOpen, setExportConfirmOpen] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [openTooltip, setOpenTooltip] = useState<"angkatan" | "periode" | null>(
    null,
  );

  const handleRequestExportExcel = () => {
    if (!mkAktif || isExportingExcel) {
      return;
    }
    setExportError(null);
    if (startDateFilter && endDateFilter && startDateFilter > endDateFilter) {
      setExportError(
        "Tanggal mulai rentang waktu tidak boleh lebih besar dari tanggal selesai.",
      );
      return;
    }
    const hasFilter =
      Boolean(angkatanFilter) || Boolean(startDateFilter) || Boolean(endDateFilter);
    const targetCount = hasFilter
      ? (pagination?.totalItems ?? items.length)
      : stats.pengajuanMahasiswa;

    const gradedCount = stats.drafPenilaian + stats.nilaiDipublikasikan;

    if (targetCount < 1) {
      setExportError(
        hasFilter
          ? "Minimal harus ada 1 mahasiswa pengaju konversi sesuai filter angkatan/rentang waktu untuk mengekspor Excel."
          : "Minimal harus ada 1 mahasiswa pengaju konversi yang terverifikasi pada mata kuliah ini untuk mengekspor nilai Excel.",
      );
      return;
    }

    if (gradedCount < 1) {
      setExportError(
        "Export Excel belum dapat dilakukan karena seluruh mahasiswa masih berstatus Belum Dinilai. Silakan isi dan simpan nilai minimal 1 mahasiswa terlebih dahulu.",
      );
      return;
    }
    setExportConfirmOpen(true);
  };

  const handleConfirmExportExcel = async () => {
    if (!mkAktif || isExportingExcel) {
      return;
    }
    setExportError(null);
    setIsExportingExcel(true);
    try {
      const qs = new URLSearchParams({ matakuliahId: mkAktif.id });
      if (angkatanFilter) {
        qs.set("angkatan", angkatanFilter);
      }
      if (startDateFilter) {
        qs.set("startDate", startDateFilter);
      }
      if (endDateFilter) {
        qs.set("endDate", endDateFilter);
      }

      const response = await fetch(
        `/api/penilaians/export-excel?${qs.toString()}`,
      );
      if (!response.ok) {
        const json = await response.json().catch(() => null);
        throw new Error(
          json?.message || "Gagal mengekspor nilai konversi ke Excel.",
        );
      }
      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
      const fallbackMatch = /filename="([^"]+)"/i.exec(disposition);
      const fileName = utf8Match?.[1]
        ? decodeURIComponent(utf8Match[1])
        : (fallbackMatch?.[1] ?? `Nilai Konversi MBKM - ${mkAktif.kodeMk}.xlsx`);

      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
      setExportConfirmOpen(false);
    } catch (err) {
      setExportConfirmOpen(false);
      setExportError(
        err instanceof Error
          ? err.message
          : "Terjadi kendala saat mengekspor file Excel.",
      );
    } finally {
      setIsExportingExcel(false);
    }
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
      matakuliahId: selectedMkId,
      status: statusFilter === "ALL" ? undefined : statusFilter,
      angkatan: angkatanFilter ? Number(angkatanFilter) : undefined,
      startDate: startDateFilter || undefined,
      endDate: endDateFilter || undefined,
      q: debouncedSearch || undefined,
      page,
      limit: 15,
    }),
    [
      selectedMkId,
      statusFilter,
      angkatanFilter,
      startDateFilter,
      endDateFilter,
      debouncedSearch,
      page,
    ],
  );

  const { data, isLoading, isError, error, refetch } =
    usePenilaiansQuery(queryParams);

  const mkAktif = data?.mkAktif ?? null;
  const daftarMkDiampu = data?.daftarMkDiampu ?? [];
  const availableAngkatans = data?.availableAngkatans ?? [];
  const hasCohortOrDateFilter =
    Boolean(angkatanFilter) || Boolean(startDateFilter) || Boolean(endDateFilter);
  const stats = data?.stats ?? {
    pengajuanMahasiswa: 0,
    belumDinilai: 0,
    drafPenilaian: 0,
    nilaiDipublikasikan: 0,
  };
  const gradedCount = stats.drafPenilaian + stats.nilaiDipublikasikan;
  const canExportExcel = stats.pengajuanMahasiswa >= 1 && gradedCount >= 1;
  const items = data?.items ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[22px] font-medium tracking-tight text-slate-900 sm:text-[26px] md:text-[28px] dark:text-white">
          Penilaian &amp; SK
        </h1>
        <p className="mt-0.5 text-[13.5px] text-slate-500 dark:text-slate-400">
          Audit bukti pendukung konversi, tinjau dokumen SK, kelola rubrik &amp;
          template, serta export nilai ke Excel (format UPI).
        </p>
      </div>

      {exportError ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
        >
          {exportError}
        </div>
      ) : null}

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
          <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-r from-[#09198F] via-[#1728A8] to-[#2335C6] p-5 text-white shadow-card sm:rounded-[24px] sm:p-6">
            <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center sm:gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#FFCE55] shadow-sm sm:h-[52px] sm:w-[52px] sm:rounded-[16px]">
                  <img
                    src="/assets/icons/penilaian/mk-diampu-book.svg"
                    alt=""
                    width={25}
                    height={25}
                    className="h-5 w-5 object-contain sm:h-[25px] sm:w-[25px]"
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10.5px] font-bold tracking-[0.08em] text-white/75 uppercase sm:text-[11px]">
                    Mata Kuliah yang Diampu
                  </p>
                  <h2 className="mt-0.5 break-words text-[15.5px] font-extrabold leading-snug tracking-tight sm:text-xl xl:text-2xl">
                    {mkAktif
                      ? `${mkAktif.kodeMk} · ${mkAktif.namaMk}`
                      : "Belum ada mata kuliah yang diampu"}
                  </h2>
                  <p className="mt-1 text-[11.5px] text-white/80 sm:mt-0.5 sm:text-xs">
                    {mkAktif
                      ? `${mkAktif.sks} SKS · Konversi kegiatan MBKM`
                      : "Hubungi Kaprodi atau Admin untuk penetapan mata kuliah pengampu."}
                  </p>
                </div>
              </div>

              <div className="flex w-full min-w-0 flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center xl:w-auto xl:shrink-0 xl:justify-end">
                {mkAktif ? (
                  <>
                    <button
                      type="button"
                      disabled={isExportingExcel}
                      onClick={handleRequestExportExcel}
                      title={
                        stats.pengajuanMahasiswa < 1
                          ? "Minimal 1 mahasiswa terverifikasi diperlukan untuk export Excel"
                          : gradedCount < 1
                            ? "Minimal 1 mahasiswa sudah dinilai diperlukan untuk export Excel"
                            : "Export daftar nilai konversi ke Excel"
                      }
                      className={cn(
                        "inline-flex min-h-[42px] w-full shrink-0 items-center justify-center gap-2 rounded-full bg-[#FFCE55] px-4 text-xs font-bold text-[#09198F] shadow-xs transition hover:bg-[#f7c034] disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-[44px] sm:w-auto",
                        !canExportExcel && "opacity-75",
                      )}
                    >
                      <FileSpreadsheet className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {isExportingExcel ? "Mengekspor..." : "Export Excel"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRubrikModalMkId(mkAktif.id)}
                      className="inline-flex min-h-[42px] w-full shrink-0 items-center justify-center rounded-full bg-white px-4 text-xs font-bold text-[#09198F] shadow-xs transition hover:bg-slate-100 sm:min-h-[44px] sm:w-auto"
                    >
                      Kelola Rubrik &amp; Template
                    </button>
                  </>
                ) : null}

                {daftarMkDiampu.length > 1 ? (
                  <div className="w-full min-w-0 sm:w-auto sm:min-w-[240px] sm:max-w-[300px]">
                    <label htmlFor="mk-selector" className="sr-only">
                      Pilih mata kuliah yang diampu
                    </label>
                    <CustomSelect
                      id="mk-selector"
                      variant="banner"
                      ariaLabel="Pilih mata kuliah yang diampu"
                      value={mkAktif?.id ?? ""}
                      onChange={(nextValue) => {
                        setSelectedMkId(nextValue || undefined);
                        setPage(1);
                      }}
                      options={daftarMkDiampu.map((mk) => ({
                        value: mk.id,
                        label: `${mk.kodeMk} · ${mk.namaMk}`,
                      }))}
                    />
                  </div>
                ) : null}
              </div>
            </div>
          </section>

          <section
            aria-label="Ringkasan statistik penilaian"
            className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
          >
            <KpiStatCard
              value={stats.pengajuanMahasiswa}
              label="Pengajuan mahasiswa"
              icon={
                <img
                  src="/assets/icons/penilaian/pengajuan-mahasiswa.svg"
                  alt=""
                  width={20}
                  height={20}
                  className="h-5 w-5 object-contain dark:brightness-0 dark:invert"
                  aria-hidden="true"
                />
              }
            />
            <KpiStatCard
              value={stats.belumDinilai}
              label="Belum dinilai"
              icon={
                <img
                  src="/assets/icons/penilaian/belum-dinilai.svg"
                  alt=""
                  width={20}
                  height={20}
                  className="h-5 w-5 object-contain dark:brightness-0 dark:invert"
                  aria-hidden="true"
                />
              }
            />
            <KpiStatCard
              value={stats.drafPenilaian}
              label="Draf penilaian"
              icon={
                <img
                  src="/assets/icons/penilaian/draf-penilaian.svg"
                  alt=""
                  width={20}
                  height={20}
                  className="h-5 w-5 object-contain dark:brightness-0 dark:invert"
                  aria-hidden="true"
                />
              }
            />
            <KpiStatCard
              value={stats.nilaiDipublikasikan}
              label="Nilai dipublikasikan"
              icon={
                <img
                  src="/assets/icons/penilaian/nilai-dipublikasikan.svg"
                  alt=""
                  width={20}
                  height={20}
                  className="h-5 w-5 object-contain dark:brightness-0 dark:invert"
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

              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="notif-tabs-scroll flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                  {STATUS_FILTER_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        setStatusFilter(option.value);
                        setPage(1);
                      }}
                      className={cn(
                        "min-h-[36px] shrink-0 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition sm:min-h-[38px] sm:px-4",
                        statusFilter === option.value
                          ? "bg-[#09198F] text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                {/* Filter Angkatan & Rentang Waktu Periode Magang */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Filter Angkatan + Responsive Tooltip */}
                  <div
                    className="group relative flex w-full items-center gap-1 sm:w-auto"
                    onMouseLeave={() =>
                      setOpenTooltip((prev) =>
                        prev === "angkatan" ? null : prev,
                      )
                    }
                  >
                    <div className="min-w-0 flex-1 sm:w-[165px] sm:flex-initial">
                      <CustomSelect
                        id="filter-angkatan"
                        ariaLabel="Filter angkatan mahasiswa"
                        value={angkatanFilter}
                        onChange={(nextVal) => {
                          setAngkatanFilter(nextVal);
                          setPage(1);
                        }}
                        triggerClassName="min-h-[42px] rounded-full border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 sm:min-h-[38px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        options={[
                          { value: "", label: "Semua Angkatan" },
                          ...availableAngkatans.map((th) => ({
                            value: String(th),
                            label: `Angkatan ${th}`,
                          })),
                        ]}
                      />
                    </div>
                    <button
                      type="button"
                      aria-label="Info filter angkatan"
                      aria-expanded={openTooltip === "angkatan"}
                      onClick={() =>
                        setOpenTooltip((prev) =>
                          prev === "angkatan" ? null : "angkatan",
                        )
                      }
                      onMouseEnter={() => setOpenTooltip("angkatan")}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-[#09198F] sm:h-8 sm:w-8 dark:hover:bg-slate-800 dark:hover:text-blue-400"
                    >
                      <Info className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <div
                      role="tooltip"
                      className={cn(
                        "pointer-events-none absolute bottom-full left-0 z-30 mb-2 w-64 max-w-[calc(100vw-3rem)] rounded-2xl border border-slate-200/80 bg-[#14213D] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-white shadow-lg transition-all duration-150 dark:border-slate-700 dark:bg-slate-800",
                        openTooltip === "angkatan"
                          ? "translate-y-0 opacity-100"
                          : "translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100",
                      )}
                    >
                      <p className="font-bold text-[#FFCE55]">
                        Filter Tahun Angkatan
                      </p>
                      <p className="mt-0.5 text-slate-200">
                        Menyaring mahasiswa berdasarkan tahun masuk kuliah
                        (misal 2022, 2023). Filter ini juga diterapkan saat{" "}
                        <strong>Export Excel</strong>.
                      </p>
                    </div>
                  </div>

                  {/* Filter Rentang Periode Magang + Responsive Tooltip */}
                  <div
                    className="group relative flex w-full items-center gap-1 sm:w-auto"
                    onMouseLeave={() =>
                      setOpenTooltip((prev) =>
                        prev === "periode" ? null : prev,
                      )
                    }
                  >
                    <div className="grid min-w-0 flex-1 grid-cols-[36px_minmax(0,1fr)] items-center gap-x-2 gap-y-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 sm:flex sm:w-auto sm:flex-initial sm:flex-nowrap sm:rounded-full sm:px-3 sm:py-1.5 dark:border-slate-700 dark:bg-slate-800">
                      <span className="text-[10.5px] font-bold text-slate-400 uppercase">
                        Dari
                      </span>
                      <input
                        type="date"
                        aria-label="Tanggal mulai rentang magang"
                        value={startDateFilter}
                        onChange={(e) => {
                          setStartDateFilter(e.target.value);
                          setPage(1);
                        }}
                        className="min-h-[32px] min-w-0 w-full bg-transparent text-xs font-semibold text-slate-700 outline-none sm:min-h-0 sm:w-auto sm:flex-initial dark:text-slate-200"
                      />
                      <span className="shrink-0 text-[10.5px] font-bold text-slate-400 uppercase">
                        s.d.
                      </span>
                      <input
                        type="date"
                        aria-label="Tanggal selesai rentang magang"
                        value={endDateFilter}
                        onChange={(e) => {
                          setEndDateFilter(e.target.value);
                          setPage(1);
                        }}
                        className="min-h-[32px] min-w-0 w-full bg-transparent text-xs font-semibold text-slate-700 outline-none sm:min-h-0 sm:w-auto sm:flex-initial dark:text-slate-200"
                      />
                    </div>
                    <button
                      type="button"
                      aria-label="Info filter rentang tanggal magang"
                      aria-expanded={openTooltip === "periode"}
                      onClick={() =>
                        setOpenTooltip((prev) =>
                          prev === "periode" ? null : "periode",
                        )
                      }
                      onMouseEnter={() => setOpenTooltip("periode")}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-[#09198F] sm:h-8 sm:w-8 dark:hover:bg-slate-800 dark:hover:text-blue-400"
                    >
                      <Info className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <div
                      role="tooltip"
                      className={cn(
                        "pointer-events-none absolute right-0 bottom-full z-30 mb-2 w-72 max-w-[calc(100vw-3rem)] rounded-2xl border border-slate-200/80 bg-[#14213D] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-white shadow-lg transition-all duration-150 dark:border-slate-700 dark:bg-slate-800",
                        openTooltip === "periode"
                          ? "translate-y-0 opacity-100"
                          : "translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100",
                      )}
                    >
                      <p className="font-bold text-[#FFCE55]">
                        Filter Rentang Periode Magang
                      </p>
                      <p className="mt-0.5 text-slate-200">
                        Menyaring mahasiswa yang jadwal magangnya berlangsung di
                        antara tanggal <strong>Dari</strong> s.d. tanggal akhir
                        tersebut. Filter ini juga diterapkan saat{" "}
                        <strong>Export Excel</strong>.
                      </p>
                    </div>
                  </div>

                  {hasCohortOrDateFilter ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAngkatanFilter("");
                        setStartDateFilter("");
                        setEndDateFilter("");
                        setPage(1);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:border-[#09198F] hover:text-[#09198F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-blue-400 dark:hover:text-blue-400"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  ) : null}
                </div>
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
                {/* Mobile Card List (< md) */}
                <div className="mt-4 space-y-3 md:hidden">
                  {items.map((item) => {
                    const kesesuaian =
                      KESESUAIAN_BADGE_MAP[item.tingkatKesesuaian];
                    const status =
                      PENILAIAN_STATUS_BADGE_MAP[item.statusPenilaian];

                    return (
                      <article
                        key={item.konversiId}
                        onClick={() => setActiveKonversiId(item.konversiId)}
                        className="cursor-pointer rounded-2xl border border-slate-200/85 bg-[#FBFCFF] p-4 transition active:scale-[0.99] dark:border-slate-800 dark:bg-slate-800/50"
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#09198F] text-xs font-bold text-white">
                              {getInitials(item.mahasiswa.nama)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-brand-ink dark:text-slate-100">
                                {item.mahasiswa.nama}
                              </p>
                              <p className="truncate text-[11.5px] text-brand-muted dark:text-slate-400">
                                {item.mahasiswa.nim} · Angk. {item.mahasiswa.angkatan}
                              </p>
                            </div>
                          </div>
                          <StatusBadge tone={status.tone} className="shrink-0">
                            {status.label}
                          </StatusBadge>
                        </div>

                        <div className="mt-3 rounded-xl bg-white px-3 py-2.5 dark:bg-slate-900/70">
                          <p className="truncate text-xs font-bold text-brand-ink dark:text-slate-100">
                            {item.namaInstansi}
                          </p>
                          <p className="truncate text-[11.5px] text-brand-muted dark:text-slate-400">
                            {item.posisi}
                          </p>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge tone={kesesuaian.tone}>
                              {kesesuaian.label}
                            </StatusBadge>
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              Berkas {item.progresBerkasPersen}%
                            </span>
                            {item.nilaiAkhir !== null ? (
                              <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-bold text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-300">
                                {item.nilaiAkhir} ({item.nilaiHuruf ?? "-"})
                              </span>
                            ) : null}
                          </div>

                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setActiveKonversiId(item.konversiId);
                            }}
                            className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#09198F]/25 bg-white px-3.5 text-xs font-bold text-[#09198F] transition hover:bg-[#F2F5FF] dark:border-blue-400/40 dark:bg-slate-900 dark:text-blue-400"
                          >
                            <span>Audit &amp; Nilai</span>
                            <span aria-hidden="true">&gt;</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Desktop & Tablet Table (>= md) */}
                <ResponsiveTableScroll className="mt-5 hidden md:block">
                  <table className="w-full min-w-[720px] border-collapse text-left">
                    <thead>
                      <tr className="bg-brand-soft text-[11px] font-semibold tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                        <th className="rounded-l-2xl px-4 py-3">Mahasiswa</th>
                        <th className="px-4 py-3">Tempat &amp; posisi MBKM</th>
                        <th className="px-4 py-3">Berkas &amp; Nilai</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="rounded-r-2xl px-4 py-3 text-right">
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
                            onClick={() => setActiveKonversiId(item.konversiId)}
                            className="cursor-pointer transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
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
                              <div className="flex flex-wrap items-center gap-1.5">
                                <StatusBadge tone={kesesuaian.tone}>
                                  {kesesuaian.label}
                                </StatusBadge>
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                  Berkas {item.progresBerkasPersen}%
                                </span>
                                {item.nilaiAkhir !== null ? (
                                  <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-bold text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-300">
                                    {item.nilaiAkhir} ({item.nilaiHuruf ?? "-"})
                                  </span>
                                ) : null}
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <StatusBadge tone={status.tone}>
                                {status.label}
                              </StatusBadge>
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-right">
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setActiveKonversiId(item.konversiId);
                                }}
                                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-brand-ink transition hover:border-[#09198F] hover:text-[#09198F] sm:min-h-[44px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-blue-400 dark:hover:text-blue-400"
                              >
                                <span>Audit &amp; Nilai</span>
                                <span aria-hidden="true">&gt;</span>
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
                        className="min-h-[44px] flex-1 rounded-full border border-slate-200 px-4 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[40px] sm:flex-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        Sebelumnya
                      </button>
                      <button
                        type="button"
                        disabled={pagination.page >= pagination.totalPages}
                        onClick={() => setPage((prev) => prev + 1)}
                        className="min-h-[44px] flex-1 rounded-full border border-slate-200 px-4 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[40px] sm:flex-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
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

      <DosenPenilaianDrawer
        konversiId={activeKonversiId}
        orderedIds={items.map((item) => item.konversiId)}
        onSelectKonversiId={(nextId) => setActiveKonversiId(nextId)}
        onOpenRubrikModal={(mkId) => setRubrikModalMkId(mkId)}
        onClose={() => setActiveKonversiId(null)}
      />

      <KelolaRubrikModal
        matakuliahId={rubrikModalMkId}
        onClose={() => setRubrikModalMkId(null)}
      />

      <ConfirmDialog
        isOpen={exportConfirmOpen}
        title="Export Nilai Konversi ke Excel?"
        description={
          mkAktif
            ? `Akan mengekspor mahasiswa yang sudah dinilai untuk mata kuliah ${mkAktif.kodeMk} · ${mkAktif.namaMk}${angkatanFilter ? ` (Angkatan ${angkatanFilter})` : ""}${startDateFilter || endDateFilter ? ` (Periode ${startDateFilter || "..."} s.d. ${endDateFilter || "..."})` : ""}.${!hasCohortOrDateFilter ? ` (${gradedCount} sudah dinilai${stats.belumDinilai > 0 ? `, ${stats.belumDinilai} berstatus Belum Dinilai dilewati` : ""})` : " Mahasiswa berstatus Belum Dinilai tidak akan ikut diekspor."} Pastikan rubrik penilaian sudah sesuai sebelum mengunduh.`
            : "Pastikan data dan rubrik penilaian sudah sesuai sebelum mengunduh file Excel."
        }
        confirmLabel="Ya, Export Excel"
        cancelLabel="Batal"
        tone="primary"
        isLoading={isExportingExcel}
        onConfirm={() => {
          void handleConfirmExportExcel();
        }}
        onClose={() => {
          if (!isExportingExcel) {
            setExportConfirmOpen(false);
          }
        }}
      />
    </div>
  );
}
