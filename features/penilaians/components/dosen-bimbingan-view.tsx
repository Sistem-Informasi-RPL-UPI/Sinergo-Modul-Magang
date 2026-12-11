"use client";

import { KpiStatCard } from "@/components/uis/kpi-stat-card";
import {
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderCheck,
  GraduationCap,
  Search,
  UserCheck,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  FilePreviewModal,
  type FilePreviewData,
} from "@/components/uis/file-preview-modal";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/uis/page-state";
import { StatusBadge } from "@/components/uis/status-badge";
import {
  PenilaianBuktiModal,
  type BuktiModalMode,
} from "@/features/penilaians/components/penilaian-bukti-modal";
import { useDosenBimbinganQuery } from "@/features/penilaians/hooks/use-penilaians";
import type { BimbinganItemDto } from "@/features/penilaians/types/penilaian.type";
import { getApiErrorMessage } from "@/libs/axios";

function formatProgramLabel(jenis: string): string {
  return jenis.replace(/_/g, " ");
}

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

export function DosenBimbinganView() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeModal, setActiveModal] = useState<{
    item: BimbinganItemDto;
    mode: Exclude<BuktiModalMode, null>;
  } | null>(null);
  const [previewFile, setPreviewFile] = useState<FilePreviewData | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (pendataanId: string, currentlyExpanded: boolean) => {
    setExpandedIds((prev) => ({
      ...prev,
      [pendataanId]: !currentlyExpanded,
    }));
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isError, error, refetch } = useDosenBimbinganQuery(
    debouncedSearch || undefined,
  );

  const itemsList = data?.items ?? [];
  const allExpanded =
    itemsList.length > 0 &&
    itemsList.every(
      (item) => expandedIds[item.pendataanId] ?? itemsList.length === 1,
    );

  const handleToggleAll = () => {
    const nextValue = !allExpanded;
    const nextMap: Record<string, boolean> = {};
    for (const item of itemsList) {
      nextMap[item.pendataanId] = nextValue;
    }
    setExpandedIds(nextMap);
  };

  const selectedModalItem = activeModal
    ? (data?.items.find(
        (item) => item.pendataanId === activeModal.item.pendataanId,
      ) ?? activeModal.item)
    : null;

  const stats = data?.stats ?? {
    totalMahasiswa: 0,
    totalLogbookMenunggu: 0,
    berkasLengkap: 0,
    totalSkDisahkan: 0,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[22px] font-medium tracking-tight text-slate-900 sm:text-[26px] md:text-[28px] dark:text-white">
          Mahasiswa Bimbingan Magang
        </h1>
        <p className="mt-0.5 text-[13.5px] text-slate-500 dark:text-slate-400">
          Tinjau bukti pendukung konversi (logbook, laporan &amp; berkas akhir,
          rubrik konversi, serta dokumen SK) untuk mahasiswa yang Anda bimbing.
        </p>
      </div>

      {data?.dosen ? (
        <section className="relative overflow-hidden rounded-[24px] bg-gradient-to-r from-[#09198F] via-[#1728A8] to-[#2335C6] p-6 text-white shadow-card">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-white/10 blur-2xl"
          />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[16px] bg-[#FFCE55] text-[#0300B7] shadow-sm">
                <GraduationCap
                  className="h-[25px] w-[25px]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </div>
              <div>
                <p className="text-[11px] font-bold tracking-[0.08em] text-white/75 uppercase">
                  Dosen Pembimbing
                </p>
                <h2 className="mt-0.5 font-heading text-xl font-bold tracking-tight sm:text-2xl">
                  {data.dosen.namaBergelar}
                </h2>
                <p className="mt-0.5 text-xs text-white/80">
                  Bimbingan &amp; Bukti Pendukung Konversi MBKM
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-xs">
                <span
                  className="h-2 w-2 rounded-full bg-[#FFCE55]"
                  aria-hidden="true"
                />
                <span>
                  {stats.totalLogbookMenunggu > 0
                    ? `${stats.totalLogbookMenunggu} logbook perlu validasi`
                    : "Semua logbook tervalidasi"}
                </span>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <section
        aria-label="Ringkasan statistik bimbingan"
        className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
      >
        <KpiStatCard
          value={stats.totalMahasiswa}
          label="Mahasiswa bimbingan"
          iconClassName="bg-[#EEF2FF] text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-400"
          icon={<Users className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />}
        />
        <KpiStatCard
          value={stats.totalLogbookMenunggu}
          label="Logbook menunggu validasi"
          iconClassName="bg-[#FEF3C7] text-[#B45309] dark:bg-amber-950/60 dark:text-amber-400"
          icon={<Clock className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />}
        />
        <KpiStatCard
          value={stats.berkasLengkap}
          label="Berkas akhir lengkap"
          iconClassName="bg-[#D1FAE5] text-[#047857] dark:bg-emerald-950/60 dark:text-emerald-400"
          icon={<FolderCheck className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />}
        />
        <KpiStatCard
          value={stats.totalSkDisahkan}
          label="SK disahkan"
          iconClassName="bg-[#EEF2FF] text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-400"
          icon={<Award className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />}
        />
      </section>

      <section className="rounded-[24px] border border-brand-border/75 bg-white p-4 shadow-card sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-heading text-lg font-medium text-brand-ink dark:text-slate-100">
              Daftar Mahasiswa Bimbingan
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted dark:text-slate-400">
              Klik kartu bukti pendukung untuk meninjau logbook, berkas akhir,
              atau rubrik konversi.
            </p>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-2 sm:flex-row sm:items-center lg:w-auto">
            {itemsList.length > 1 ? (
              <button
                type="button"
                onClick={handleToggleAll}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 transition hover:border-[#09198F] hover:text-[#09198F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-blue-400 dark:hover:text-blue-400"
              >
                {allExpanded ? "Ringkas semua" : "Buka semua"}
              </button>
            ) : null}

            <div className="relative w-full min-w-0 sm:flex-1 lg:w-72 lg:flex-initial xl:w-80">
              <label htmlFor="search-bimbingan" className="sr-only">
                Cari mahasiswa bimbingan
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                strokeWidth={2}
                aria-hidden="true"
              />
              <input
                id="search-bimbingan"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari nama, NIM, instansi, atau posisi..."
                className="min-h-[44px] w-full rounded-full border border-slate-200 bg-slate-50 pr-4 pl-10 text-base font-medium text-slate-800 outline-none transition focus:border-[#09198F] focus:bg-white sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400 dark:focus:bg-slate-800"
              />
            </div>
          </div>
        </div>

        <div className="mt-5">
          {isLoading ? (
            <LoadingStateCard title="Memuat daftar mahasiswa bimbingan..." />
          ) : isError ? (
            <ErrorStateCard
              message={getApiErrorMessage(
                error,
                "Gagal memuat daftar mahasiswa bimbingan.",
              )}
              onRetry={() => {
                void refetch();
              }}
            />
          ) : !data || data.items.length === 0 ? (
            <EmptyStateCard
              title="Belum ada mahasiswa bimbingan terverifikasi"
              description="Mahasiswa yang memilih Anda sebagai Dosen Pembimbing (dan pendataannya sudah diverifikasi) akan muncul di sini."
            />
          ) : (
            <div className="space-y-3 sm:space-y-4">
              {data.items.map((item) => {
                const { logbookSummary, berkasAkhir, rubrikKonversiPdfUrl } =
                  item.buktiPendukung;
                const berkasCount = berkasAkhir?.wajibTerunggahCount ?? 0;
                const berkasComplete = berkasCount >= 5;
                const isExpanded =
                  expandedIds[item.pendataanId] ?? data.items.length === 1;

                return (
                  <article
                    key={item.pendataanId}
                    className="rounded-[20px] border border-brand-border/80 bg-white p-4 transition hover:border-[#09198F]/30 hover:shadow-card sm:p-5 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-blue-500/40"
                  >
                    {/* Header Mahasiswa (Accordion Trigger) */}
                    <div
                      className={
                        isExpanded
                          ? "flex items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800"
                          : "flex items-start justify-between gap-3"
                      }
                    >
                      <button
                        type="button"
                        onClick={() =>
                          toggleExpand(item.pendataanId, isExpanded)
                        }
                        aria-expanded={isExpanded}
                        className="flex min-w-0 flex-1 items-start gap-3 text-left sm:gap-3.5"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#09198F] text-xs font-bold text-white shadow-xs sm:h-11 sm:w-11">
                          {getInitials(item.mahasiswa.nama)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                            <h3 className="font-heading text-[15px] font-semibold text-brand-ink sm:text-base dark:text-slate-100">
                              {item.mahasiswa.nama}
                            </h3>
                            <StatusBadge
                              tone={
                                item.peranPembimbing === "PEMBIMBING_UTAMA"
                                  ? "info"
                                  : "neutral"
                              }
                            >
                              {item.peranPembimbing === "PEMBIMBING_UTAMA"
                                ? "Pembimbing Utama"
                                : "Dosen Kunjung"}
                            </StatusBadge>
                            {!isExpanded &&
                            logbookSummary.menungguValidasi > 0 ? (
                              <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#B45309] dark:bg-amber-950/60 dark:text-amber-300">
                                {logbookSummary.menungguValidasi} logbook
                                menunggu
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-0.5 text-xs text-brand-muted dark:text-slate-400">
                            NIM {item.mahasiswa.nim} · Angkatan{" "}
                            {item.mahasiswa.angkatan} ·{" "}
                            {item.semester.namaSemester}
                          </p>
                          {!isExpanded ? (
                            <p className="mt-1 truncate text-xs font-medium text-slate-600 dark:text-slate-300">
                              {item.pendataan.namaInstansi} ·{" "}
                              {item.pendataan.posisi}
                            </p>
                          ) : null}
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-2">
                        {!isExpanded ? (
                          <div className="hidden items-center gap-1.5 text-[11px] font-semibold md:flex">
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              Logbook {logbookSummary.tervalidasi}/
                              {logbookSummary.totalEntri}
                            </span>
                            <span
                              className={
                                berkasComplete
                                  ? "rounded-full bg-[#D1FAE5] px-2.5 py-1 text-[#047857] dark:bg-emerald-950/60 dark:text-emerald-300"
                                  : "rounded-full bg-slate-100 px-2.5 py-1 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                              }
                            >
                              Berkas {berkasCount}/5
                            </span>
                          </div>
                        ) : null}

                        {item.pendataan.fileLoaAwalUrl ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewFile({
                                url: item.pendataan.fileLoaAwalUrl!,
                                title: `LOA · ${item.mahasiswa.nama}`,
                                fileName:
                                  item.pendataan.fileLoaAwalNama ?? "LOA.pdf",
                              })
                            }
                            className="hidden min-h-[40px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-brand-ink transition hover:border-[#09198F] hover:bg-[#F5F7FF] hover:text-[#09198F] sm:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-blue-400 dark:hover:text-blue-400"
                          >
                            <FileText
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Lihat LOA</span>
                          </button>
                        ) : null}

                        <button
                          type="button"
                          onClick={() =>
                            toggleExpand(item.pendataanId, isExpanded)
                          }
                          aria-expanded={isExpanded}
                          aria-label={
                            isExpanded
                              ? `Tutup detail ${item.mahasiswa.nama}`
                              : `Buka detail ${item.mahasiswa.nama}`
                          }
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200/90 bg-slate-50 text-slate-500 transition hover:border-[#09198F]/40 hover:bg-[#F5F7FF] hover:text-[#09198F] sm:h-10 sm:w-10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-blue-400/50 dark:hover:text-blue-400"
                        >
                          <ChevronDown
                            className={`h-4 w-4 transition-transform duration-200 ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>

                    {isExpanded ? (
                      <>
                        {item.pendataan.fileLoaAwalUrl ? (
                          <div className="mt-3 sm:hidden">
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewFile({
                                  url: item.pendataan.fileLoaAwalUrl!,
                                  title: `LOA · ${item.mahasiswa.nama}`,
                                  fileName:
                                    item.pendataan.fileLoaAwalNama ?? "LOA.pdf",
                                })
                              }
                              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-brand-ink transition hover:border-[#09198F] hover:bg-[#F5F7FF] hover:text-[#09198F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-blue-400 dark:hover:text-blue-400"
                            >
                              <FileText
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Lihat LOA</span>
                            </button>
                          </div>
                        ) : null}

                        {/* Ringkasan Tempat & Periode Magang */}
                    <div className="mt-4 grid grid-cols-1 gap-2.5 rounded-2xl bg-brand-soft/70 p-3.5 text-xs sm:grid-cols-2 lg:grid-cols-4 dark:bg-slate-800/50">
                      <div className="flex items-start gap-2">
                        <Building2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#09198F] dark:text-blue-400"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] text-brand-muted dark:text-slate-400">
                            Instansi Mitra
                          </p>
                          <p className="truncate font-semibold text-brand-ink dark:text-slate-100">
                            {item.pendataan.namaInstansi}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2">
                        <Briefcase
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#09198F] dark:text-blue-400"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] text-brand-muted dark:text-slate-400">
                            Posisi &amp; Skema
                          </p>
                          <p className="truncate font-semibold text-brand-ink dark:text-slate-100">
                            {item.pendataan.posisi}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {formatProgramLabel(item.pendataan.jenisProgram)} ·{" "}
                            {item.pendataan.modeKegiatan}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2">
                        <Calendar
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#09198F] dark:text-blue-400"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] text-brand-muted dark:text-slate-400">
                            Periode Magang
                          </p>
                          <p className="font-semibold text-brand-ink dark:text-slate-100">
                            {item.pendataan.tanggalMulai} s.d.{" "}
                            {item.pendataan.tanggalSelesai}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2">
                        <UserCheck
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#09198F] dark:text-blue-400"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] text-brand-muted dark:text-slate-400">
                            Pembimbing Lapangan
                          </p>
                          <p className="truncate font-semibold text-brand-ink dark:text-slate-100">
                            {item.pendataan.pembimbingLapangan || "-"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Bukti Pendukung Konversi */}
                    <div className="mt-4">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-brand-ink dark:text-slate-100">
                          Bukti Pendukung Konversi
                        </p>
                      </div>

                      <div className="mt-2.5 grid grid-cols-1 gap-3 md:grid-cols-3">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveModal({ item, mode: "logbook" })
                          }
                          className="group flex min-h-[78px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left transition hover:border-[#09198F] hover:bg-[#F5F7FF] dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-blue-400 dark:hover:bg-slate-800"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-400">
                              <BookOpen
                                className="h-[18px] w-[18px]"
                                strokeWidth={1.9}
                                aria-hidden="true"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="text-xs font-bold text-brand-ink dark:text-slate-100">
                                  Logbook Kegiatan Magang
                                </p>
                                {logbookSummary.menungguValidasi > 0 ? (
                                  <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#B45309] dark:bg-amber-950/60 dark:text-amber-300">
                                    {logbookSummary.menungguValidasi} menunggu
                                  </span>
                                ) : null}
                              </div>
                              <p className="mt-0.5 text-[11px] text-brand-muted dark:text-slate-400">
                                {logbookSummary.totalEntri} entri ·{" "}
                                {logbookSummary.tervalidasi} tervalidasi
                              </p>
                            </div>
                          </div>
                          <ChevronRight
                            className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#09198F] dark:group-hover:text-blue-400"
                            aria-hidden="true"
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setActiveModal({ item, mode: "berkas" })
                          }
                          className="group flex min-h-[78px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left transition hover:border-[#09198F] hover:bg-[#F5F7FF] dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-blue-400 dark:hover:bg-slate-800"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div
                              className={
                                berkasComplete
                                  ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D1FAE5] text-[#047857] dark:bg-emerald-950/60 dark:text-emerald-400"
                                  : "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-400"
                              }
                            >
                              <FileCheck2
                                className="h-[18px] w-[18px]"
                                strokeWidth={1.9}
                                aria-hidden="true"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-brand-ink dark:text-slate-100">
                                Laporan &amp; Berkas Akhir
                              </p>
                              <p className="mt-0.5 text-[11px] text-brand-muted dark:text-slate-400">
                                {berkasAkhir
                                  ? `${berkasAkhir.wajibTerunggahCount} dari 6 wajib`
                                  : "Belum ada berkas"}
                              </p>
                            </div>
                          </div>
                          <ChevronRight
                            className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#09198F] dark:group-hover:text-blue-400"
                            aria-hidden="true"
                          />
                        </button>

                        {rubrikKonversiPdfUrl ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewFile({
                                url: rubrikKonversiPdfUrl,
                                title: `Logbook Kegiatan · ${item.mahasiswa.nama}`,
                                fileName: `Logbook_${item.mahasiswa.nama}.pdf`,
                              })
                            }
                            className="group flex min-h-[78px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left transition hover:border-[#09198F] hover:bg-[#F5F7FF] dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-blue-400 dark:hover:bg-slate-800"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-400">
                                <FileSpreadsheet
                                  className="h-[18px] w-[18px]"
                                  strokeWidth={1.9}
                                  aria-hidden="true"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-brand-ink dark:text-slate-100">
                                  Logbook Kegiatan (PDF)
                                </p>
                                <p className="mt-0.5 text-[11px] text-brand-muted dark:text-slate-400">
                                  Buka dokumen PDF logbook kegiatan
                                </p>
                              </div>
                            </div>
                            <ChevronRight
                              className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#09198F] dark:group-hover:text-blue-400"
                              aria-hidden="true"
                            />
                          </button>
                        ) : (
                          <div className="flex min-h-[78px] items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/30">
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                                <FileSpreadsheet
                                  className="h-[18px] w-[18px]"
                                  strokeWidth={1.9}
                                  aria-hidden="true"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                  Logbook Kegiatan (PDF)
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                                  Belum diunggah mahasiswa
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Mata Kuliah Konversi & Dokumen SK */}
                    <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 lg:grid-cols-2 dark:border-slate-800">
                      <div className="rounded-2xl bg-brand-soft/50 p-3.5 dark:bg-slate-800/40">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                            Mata Kuliah Konversi
                          </p>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 shadow-2xs dark:bg-slate-800 dark:text-slate-300">
                            {item.konversiMks.length} MK
                          </span>
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {item.konversiMks.map((mk) => (
                            <span
                              key={mk.id}
                              className="inline-flex w-full items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs text-slate-700 shadow-2xs sm:w-auto sm:py-1.5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            >
                              <strong className="shrink-0 rounded-md bg-[#EEF2FF] px-1.5 py-0.5 text-[11px] font-bold text-[#0300B7] dark:bg-blue-950/70 dark:text-blue-300">
                                {mk.kodeMk}
                              </strong>
                              <span className="min-w-0 flex-1 font-medium leading-snug">
                                {mk.namaMk}
                              </span>
                              <span className="shrink-0 whitespace-nowrap text-[11px] text-slate-500 dark:text-slate-400">
                                ({mk.sksKonversi} SKS
                                {mk.nilaiHuruf ? ` · ${mk.nilaiHuruf}` : ""})
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-2xl bg-brand-soft/50 p-3.5 dark:bg-slate-800/40">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                            Dokumen SK Terkait
                          </p>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 shadow-2xs dark:bg-slate-800 dark:text-slate-300">
                            {item.dokumenSks.length}
                          </span>
                        </div>
                        {item.dokumenSks.length === 0 ? (
                          <p className="mt-2.5 text-xs text-slate-400 dark:text-slate-500">
                            Belum ada dokumen SK tercatat.
                          </p>
                        ) : (
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            {item.dokumenSks.map((sk) => (
                              <button
                                key={sk.id}
                                type="button"
                                onClick={() =>
                                  setPreviewFile({
                                    url: `/api/sks/${sk.id}/unduh`,
                                    title: `Dokumen SK · ${sk.nomorSk}`,
                                    fileName: `${sk.nomorSk}.pdf`,
                                    downloadUrl: `/api/sks/${sk.id}/unduh?download=1`,
                                  })
                                }
                                className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-[#09198F] shadow-2xs transition hover:border-[#09198F] hover:bg-[#F5F7FF] dark:border-slate-700 dark:bg-slate-900 dark:text-blue-400 dark:hover:border-blue-400 dark:hover:bg-slate-800"
                              >
                                <Download
                                  className="h-3.5 w-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{sk.nomorSk}</span>
                                <StatusBadge
                                  tone={
                                    sk.statusPengesahan === "DISAHKAN"
                                      ? "success"
                                      : "warning"
                                  }
                                  className="px-2 py-0.5 text-[10px]"
                                >
                                  {sk.statusPengesahan === "DISAHKAN"
                                    ? "Resmi"
                                    : "Draf"}
                                </StatusBadge>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                      </>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {selectedModalItem && activeModal ? (
        <PenilaianBuktiModal
          mode={activeModal.mode}
          mahasiswaNama={selectedModalItem.mahasiswa.nama}
          buktiPendukung={selectedModalItem.buktiPendukung}
          canValidateLogbook={
            selectedModalItem.peranPembimbing === "PEMBIMBING_UTAMA"
          }
          onClose={() => setActiveModal(null)}
        />
      ) : null}
      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  );
}
