"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  FileSpreadsheet,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  Unlock,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { CloseCrossIcon } from "@/components/layouts/nav-icons";
import { ConfirmDialog } from "@/components/uis/confirm-dialog";
import {
  FilePreviewModal,
  type FilePreviewData,
} from "@/components/uis/file-preview-modal";
import { ModalPortal } from "@/components/uis/modal-portal";
import { ErrorStateCard, LoadingStateCard } from "@/components/uis/page-state";
import { StatusBadge } from "@/components/uis/status-badge";
import {
  PenilaianBuktiModal,
  type BuktiModalMode,
} from "@/features/penilaians/components/penilaian-bukti-modal";
import { PublishPenilaianDialog } from "@/features/penilaians/components/publish-penilaian-dialog";
import {
  usePenilaianDetailQuery,
  usePublishPenilaianMutation,
  useSavePenilaianDraftMutation,
  useUnpublishPenilaianMutation,
} from "@/features/penilaians/hooks/use-penilaians";
import {
  penilaianFormSchema,
  type PenilaianFormValues,
} from "@/features/penilaians/schemas/penilaian-form.schema";
import type { PenilaianEvaluationDetailDto } from "@/features/penilaians/types/penilaian.type";
import { getApiErrorMessage } from "@/libs/axios";
import { cn } from "@/utils/cn";
import { evaluateRubricConversion } from "@/utils/grade-converter";

interface DosenPenilaianDrawerProps {
  konversiId: string | null;
  orderedIds: string[];
  onSelectKonversiId: (nextId: string) => void;
  onOpenRubrikModal: (matakuliahId: string) => void;
  onClose: () => void;
}

const PROGRAM_LABEL_MAP: Record<
  PenilaianEvaluationDetailDto["pendataan"]["jenisProgram"],
  string
> = {
  MSIB: "Magang Bersertifikat",
  SI: "Studi Independen",
  PMM: "Pertukaran Mahasiswa Merdeka",
  KM: "Kampus Mengajar",
  IISMA: "IISMA",
  WMK: "Wirausaha Merdeka",
  PM: "Proyek Mandiri",
  MM: "Magang Mandiri",
  RISET: "Riset",
};

const KESESUAIAN_BADGE_MAP: Record<
  PenilaianEvaluationDetailDto["evaluasi"]["tingkatKesesuaian"],
  { label: string; tone: "success" | "info" }
> = {
  SANGAT_SESUAI: { label: "Sangat sesuai", tone: "success" },
  SESUAI: { label: "Sesuai", tone: "info" },
};

const PENILAIAN_STATUS_BADGE_MAP: Record<
  PenilaianEvaluationDetailDto["evaluasi"]["statusPenilaian"],
  { label: string; tone: "danger" | "warning" | "success" }
> = {
  BELUM_DINILAI: { label: "Belum dinilai", tone: "danger" },
  DRAF: { label: "Draf tersimpan", tone: "warning" },
  DIPUBLIKASIKAN: { label: "Dipublikasikan", tone: "success" },
};

const shortDateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatShortDate(raw: string): string {
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return raw;
  }
  return shortDateFormatter.format(parsed);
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

export function DosenPenilaianDrawer(props: DosenPenilaianDrawerProps) {
  if (!props.konversiId) {
    return null;
  }

  return (
    <DosenPenilaianDrawerContent
      key={props.konversiId}
      {...props}
      konversiId={props.konversiId}
    />
  );
}

interface DosenPenilaianDrawerContentProps
  extends Omit<DosenPenilaianDrawerProps, "konversiId"> {
  konversiId: string;
}

function DosenPenilaianDrawerContent({
  konversiId,
  orderedIds,
  onSelectKonversiId,
  onOpenRubrikModal,
  onClose,
}: DosenPenilaianDrawerContentProps) {
  const { data, isLoading, isError, error, refetch } =
    usePenilaianDetailQuery(konversiId);
  const saveDraftMutation = useSavePenilaianDraftMutation();
  const publishMutation = usePublishPenilaianMutation();
  const unpublishMutation = useUnpublishPenilaianMutation();

  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
  const [unpublishConfirmOpen, setUnpublishConfirmOpen] = useState(false);
  const [pendingPublishValues, setPendingPublishValues] =
    useState<PenilaianFormValues | null>(null);
  const [buktiModalMode, setBuktiModalMode] = useState<BuktiModalMode>(null);
  const [previewFile, setPreviewFile] = useState<FilePreviewData | null>(null);
  const [scoreHints, setScoreHints] = useState<
    Record<number, { tone: "info" | "warning"; text: string }>
  >({});
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  // Tutup dengan tombol Escape (jika sub-modal tidak terbuka)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !buktiModalMode &&
        !previewFile &&
        !publishConfirmOpen &&
        !unpublishConfirmOpen
      ) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    konversiId,
    buktiModalMode,
    previewFile,
    publishConfirmOpen,
    unpublishConfirmOpen,
    onClose,
  ]);

  const formValues = useMemo<PenilaianFormValues>(
    () => ({
      nilaiRubriks:
        data?.evaluasi.rubrikItems.map((item) => ({
          komponenRubrikId: item.komponenRubrikId,
          skor: item.skor ?? 0,
        })) ?? [],
      catatanDosenPengampu: data?.evaluasi.catatanDosenPengampu ?? "",
    }),
    [data],
  );

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<PenilaianFormValues>({
    resolver: zodResolver(penilaianFormSchema),
    values: formValues,
  });

  const { fields } = useFieldArray({
    control,
    name: "nilaiRubriks",
  });

  const watchedRubriks = useWatch({
    control,
    name: "nilaiRubriks",
  });

  const previewConversion = useMemo(() => {
    const rubrikMeta = data?.evaluasi.rubrikItems ?? [];
    if (
      rubrikMeta.length === 0 ||
      !watchedRubriks ||
      watchedRubriks.length !== rubrikMeta.length
    ) {
      return null;
    }

    const pairs = rubrikMeta.map((meta, index) => ({
      skor: Number(watchedRubriks[index]?.skor),
      bobotPersen: meta.bobotPersen,
    }));

    const allValid = pairs.every(
      (item) =>
        Number.isFinite(item.skor) && item.skor >= 0 && item.skor <= 100,
    );
    if (!allValid) {
      return null;
    }

    try {
      return evaluateRubricConversion(pairs);
    } catch {
      return null;
    }
  }, [data?.evaluasi.rubrikItems, watchedRubriks]);

  const currentIndex = orderedIds.indexOf(konversiId);
  const prevId = currentIndex > 0 ? orderedIds[currentIndex - 1] : null;
  const nextId =
    currentIndex >= 0 && currentIndex < orderedIds.length - 1
      ? orderedIds[currentIndex + 1]
      : null;

  const buildPayload = (values: PenilaianFormValues) => ({
    nilaiRubriks: values.nilaiRubriks.map((item) => ({
      komponenRubrikId: item.komponenRubrikId,
      skor: item.skor,
    })),
    catatanDosenPengampu: values.catatanDosenPengampu?.trim() || null,
  });

  const handleSaveDraft = async (values: PenilaianFormValues) => {
    setFeedback(null);
    try {
      await saveDraftMutation.mutateAsync({
        konversiId,
        payload: buildPayload(values),
      });
      setFeedback({
        tone: "success",
        text: "Draf penilaian rubrik berhasil disimpan.",
      });
    } catch (err) {
      setFeedback({
        tone: "error",
        text: getApiErrorMessage(err, "Gagal menyimpan draf penilaian."),
      });
    }
  };

  const handleRequestPublish = (values: PenilaianFormValues) => {
    setFeedback(null);
    setPendingPublishValues(values);
    setPublishConfirmOpen(true);
  };

  const handleConfirmPublish = async () => {
    if (!pendingPublishValues) {
      return;
    }
    setFeedback(null);
    try {
      await publishMutation.mutateAsync({
        konversiId,
        payload: buildPayload(pendingPublishValues),
      });
      setPublishConfirmOpen(false);
      setPendingPublishValues(null);
      setFeedback({
        tone: "success",
        text: "Nilai konversi berhasil dipublikasikan dan dikunci.",
      });
    } catch (err) {
      setPublishConfirmOpen(false);
      setFeedback({
        tone: "error",
        text: getApiErrorMessage(err, "Gagal mempublikasikan nilai konversi."),
      });
    }
  };

  const handleConfirmUnpublish = async () => {
    setFeedback(null);
    try {
      await unpublishMutation.mutateAsync(konversiId);
      setUnpublishConfirmOpen(false);
      setFeedback({
        tone: "success",
        text: "Publikasi nilai dibatalkan. Anda kini dapat memperbarui nilai dan memvalidasi logbook.",
      });
    } catch (err) {
      setUnpublishConfirmOpen(false);
      setFeedback({
        tone: "error",
        text: getApiErrorMessage(err, "Gagal membatalkan publikasi nilai."),
      });
    }
  };

  const isReadOnly = data ? data.isLocked || !data.canEvaluate : true;
  const evaluasi = data?.evaluasi;
  const hasActiveGrade =
    evaluasi?.statusPenilaian !== "BELUM_DINILAI" || isDirty;
  const displayedFinalScore = hasActiveGrade
    ? evaluasi?.statusPenilaian === "DIPUBLIKASIKAN"
      ? evaluasi.nilaiAkhir
      : (previewConversion?.nilaiAkhir ?? evaluasi?.nilaiAkhir ?? null)
    : null;
  const displayedLetterGrade = hasActiveGrade
    ? evaluasi?.statusPenilaian === "DIPUBLIKASIKAN"
      ? evaluasi.nilaiHuruf
      : (previewConversion?.nilaiHuruf ?? evaluasi?.nilaiHuruf ?? null)
    : null;
  const displayedBobotMutu = hasActiveGrade
    ? evaluasi?.statusPenilaian === "DIPUBLIKASIKAN"
      ? evaluasi.bobotMutu
      : (previewConversion?.bobotMutu ?? evaluasi?.bobotMutu ?? null)
    : null;

  const gradeBadgeToneClass =
    displayedLetterGrade === "A" || displayedLetterGrade === "A-"
      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800"
      : displayedLetterGrade === "B+" ||
          displayedLetterGrade === "B" ||
          displayedLetterGrade === "B-"
        ? "bg-[#EEF2FF] text-[#0300B7] ring-1 ring-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-800"
        : displayedLetterGrade === "C+" || displayedLetterGrade === "C"
          ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800"
          : displayedLetterGrade === "D" || displayedLetterGrade === "E"
            ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800"
            : "bg-[#EEF2FF] text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-300";

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[55] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] transition-opacity sm:items-center sm:p-5 dark:bg-slate-950/75"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-penilaian-title"
        onClick={onClose}
      >
        <div
          className="flex max-h-[94dvh] w-full max-w-[860px] flex-col overflow-hidden rounded-t-[24px] bg-[#F8FAFF] shadow-2xl sm:max-h-[90dvh] sm:rounded-[24px] dark:border dark:border-slate-800 dark:bg-slate-950"
          onClick={(event) => event.stopPropagation()}
        >
          {/* Sticky Top Header */}
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E1E5F2] bg-white px-4 py-3.5 sm:px-6 sm:py-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#09198F] text-xs font-bold text-white sm:h-11 sm:w-11 sm:text-sm">
                {data ? getInitials(data.mahasiswa.nama) : "..."}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="drawer-penilaian-title"
                    className="truncate font-heading text-base font-bold text-[#14213D] sm:text-lg dark:text-white"
                  >
                    {data ? data.mahasiswa.nama : "Memuat detail mahasiswa..."}
                  </h2>
                  {data ? (
                    <StatusBadge
                      tone={
                        PENILAIAN_STATUS_BADGE_MAP[
                          data.evaluasi.statusPenilaian
                        ].tone
                      }
                    >
                      {
                        PENILAIAN_STATUS_BADGE_MAP[
                          data.evaluasi.statusPenilaian
                        ].label
                      }
                    </StatusBadge>
                  ) : null}
                </div>
                <p className="mt-0.5 truncate text-xs text-[#71809B] dark:text-slate-400">
                  {data
                    ? `${data.mahasiswa.nim} · ${data.matakuliah.kodeMk} ${data.matakuliah.namaMk}`
                    : "Audit bukti pendukung, dokumen SK, dan evaluasi rubrik"}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {orderedIds.length > 1 ? (
                <div className="hidden items-center gap-1 rounded-full border border-slate-200 bg-slate-50 p-1 sm:flex dark:border-slate-700 dark:bg-slate-800">
                  <button
                    type="button"
                    disabled={!prevId}
                    onClick={() => prevId && onSelectKonversiId(prevId)}
                    aria-label="Mahasiswa sebelumnya"
                    title="Mahasiswa sebelumnya"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-600 transition hover:bg-white hover:text-[#09198F] disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-blue-400"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-1.5 text-[11px] font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                    {currentIndex + 1}/{orderedIds.length}
                  </span>
                  <button
                    type="button"
                    disabled={!nextId}
                    onClick={() => nextId && onSelectKonversiId(nextId)}
                    aria-label="Mahasiswa berikutnya"
                    title="Mahasiswa berikutnya"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-600 transition hover:bg-white hover:text-[#09198F] disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-blue-400"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              ) : null}

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup panel penilaian"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <CloseCrossIcon className="h-5 w-5" />
              </button>
            </div>
          </header>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
            {isLoading ? (
              <LoadingStateCard
                title="Memuat bukti pendukung & rubrik evaluasi..."
                rows={4}
              />
            ) : isError || !data ? (
              <ErrorStateCard
                title="Gagal memuat detail penilaian"
                message={getApiErrorMessage(
                  error,
                  "Data evaluasi konversi mahasiswa tidak dapat dimuat.",
                )}
                onRetry={() => void refetch()}
              />
            ) : (
              <div className="space-y-5">
                {feedback ? (
                  <div
                    role="status"
                    className={cn(
                      "rounded-2xl border px-4 py-3 text-xs font-semibold sm:text-sm",
                      feedback.tone === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
                    )}
                  >
                    {feedback.text}
                  </div>
                ) : null}

                {/* 1. Ringkasan Informasi Magang */}
                <section className="rounded-[20px] border border-[#E1E5F2]/85 bg-white p-4 shadow-2xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                      Informasi Kegiatan MBKM
                    </h3>
                    <StatusBadge
                      tone={
                        KESESUAIAN_BADGE_MAP[data.evaluasi.tingkatKesesuaian]
                          .tone
                      }
                    >
                      {
                        KESESUAIAN_BADGE_MAP[data.evaluasi.tingkatKesesuaian]
                          .label
                      }
                    </StatusBadge>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Instansi Mitra
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-[#14213D] dark:text-slate-100">
                        {data.pendataan.namaInstansi}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Posisi &amp; Program
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-[#14213D] dark:text-slate-100">
                        {data.pendataan.posisi} ·{" "}
                        {PROGRAM_LABEL_MAP[data.pendataan.jenisProgram]}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Periode
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-[#14213D] dark:text-slate-100">
                        {formatShortDate(data.pendataan.tanggalMulai)} –{" "}
                        {formatShortDate(data.pendataan.tanggalSelesai)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 sm:col-span-1 lg:col-span-2 dark:bg-slate-800/60">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Dosen Pembimbing (Dosen Wali)
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-[#14213D] dark:text-slate-100">
                        {data.pendataan.dosenPembimbing.namaBergelar}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Pembimbing Lapangan
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-[#14213D] dark:text-slate-100">
                        {data.pendataan.pembimbingLapangan || "-"}
                      </p>
                    </div>
                  </div>
                </section>

                {/* 2. Bukti Pendukung & Dokumen SK */}
                <section className="rounded-[20px] border border-[#E1E5F2]/85 bg-white p-4 shadow-2xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-400">
                        <ShieldCheck
                          className="h-[18px] w-[18px]"
                          strokeWidth={1.9}
                          aria-hidden="true"
                        />
                      </div>
                      <div>
                        <h3 className="font-heading text-sm font-bold text-[#14213D] dark:text-slate-100">
                          Bukti Pendukung &amp; Dokumen SK
                        </h3>
                        <p className="text-[11.5px] text-[#71809B] dark:text-slate-400">
                          Klik kartu untuk audit/ACC logbook, cek berkas akhir,
                          atau unduh SK.
                        </p>
                      </div>
                    </div>

                    {data.evaluasi.nilaiInstansiRef !== null ? (
                      <span className="inline-flex items-center rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-300">
                        Nilai Instansi:{" "}
                        {data.evaluasi.nilaiInstansiRef.toFixed(2)}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => setBuktiModalMode("logbook")}
                      className="group flex min-h-[72px] items-center justify-between gap-2.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-left transition hover:border-[#09198F] hover:bg-[#F5F7FF] dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-blue-400 dark:hover:bg-slate-800"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-400">
                          <BookOpen className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#14213D] dark:text-slate-100">
                            Logbook Kegiatan
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#71809B] dark:text-slate-400">
                            {data.buktiPendukung.logbookSummary.totalEntri} entri
                            {data.buktiPendukung.logbookSummary
                              .menungguValidasi > 0
                              ? ` · ${data.buktiPendukung.logbookSummary.menungguValidasi} menunggu`
                              : ""}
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
                      onClick={() => setBuktiModalMode("berkas")}
                      className="group flex min-h-[72px] items-center justify-between gap-2.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-left transition hover:border-[#09198F] hover:bg-[#F5F7FF] dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-blue-400 dark:hover:bg-slate-800"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div
                          className={
                            data.buktiPendukung.berkasAkhir?.statusBerkas ===
                            "LENGKAP_DIKIRIM"
                              ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D1FAE5] text-[#047857] dark:bg-emerald-950/60 dark:text-emerald-400"
                              : "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-400"
                          }
                        >
                          <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#14213D] dark:text-slate-100">
                            Berkas Akhir
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#71809B] dark:text-slate-400">
                            {data.buktiPendukung.berkasAkhir
                              ? `${data.buktiPendukung.berkasAkhir.wajibTerunggahCount} dari 6 wajib`
                              : "Belum ada berkas"}
                          </p>
                        </div>
                      </div>
                      <ChevronRight
                        className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#09198F] dark:group-hover:text-blue-400"
                        aria-hidden="true"
                      />
                    </button>

                    {data.buktiPendukung.rubrikKonversiPdfUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewFile({
                            url: data.buktiPendukung.rubrikKonversiPdfUrl!,
                            title: `Logbook Kegiatan (PDF) · ${data.mahasiswa.nama}`,
                            fileName: `Logbook_${data.mahasiswa.nama}.pdf`,
                          })
                        }
                        className="group flex min-h-[72px] items-center justify-between gap-2.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-left transition hover:border-[#09198F] hover:bg-[#F5F7FF] dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-blue-400 dark:hover:bg-slate-800"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-400">
                            <FileSpreadsheet
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#14213D] dark:text-slate-100">
                              Logbook (PDF)
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#71809B] dark:text-slate-400">
                              Preview PDF
                            </p>
                          </div>
                        </div>
                        <ChevronRight
                          className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#09198F] dark:group-hover:text-blue-400"
                          aria-hidden="true"
                        />
                      </button>
                    ) : (
                      <div className="flex min-h-[72px] items-center gap-2.5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800/30">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                          <FileSpreadsheet
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-500 dark:text-slate-400">
                            Logbook (PDF)
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                            Belum diunggah
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                {/* 3. Rubrik Penilaian */}
                <section className="rounded-[20px] border border-[#E1E5F2]/85 bg-white p-4 shadow-2xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-heading text-sm font-bold text-[#14213D] dark:text-slate-100">
                        Rubrik Penilaian · {data.matakuliah.namaMk}
                      </h3>
                      <p className="text-[11.5px] text-[#71809B] dark:text-slate-400">
                        Masukkan nilai 0–100 untuk setiap komponen rubrik.
                      </p>
                    </div>

                    {!isReadOnly ? (
                      <button
                        type="button"
                        onClick={() => onOpenRubrikModal(data.matakuliah.id)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#0300B7]/30 bg-[#F2F5FF] px-3.5 text-xs font-semibold text-[#0300B7] transition hover:bg-[#E4EAFF] dark:border-blue-400/40 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-950"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        <span>Atur Rubrik</span>
                      </button>
                    ) : null}
                  </div>

                  <div className="mt-4 space-y-3">
                    {fields.map((field, index) => {
                      const meta = data.evaluasi.rubrikItems[index];
                      const rowError = errors.nilaiRubriks?.[index]?.skor;
                      const rowHint = scoreHints[index];
                      const skorRegister = register(
                        `nilaiRubriks.${index}.skor`,
                        {
                          valueAsNumber: true,
                        },
                      );

                      return (
                        <div
                          key={field.id}
                          className="flex flex-col gap-3 rounded-2xl border border-[#E7EBF6] bg-[#FBFCFF] p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-800/40"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-bold text-[#14213D] dark:text-slate-100">
                                {meta?.namaKomponen ?? `Komponen ${index + 1}`}
                              </p>
                              <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-bold text-[#0300B7] tabular-nums dark:bg-blue-950/60 dark:text-blue-300">
                                Bobot {meta?.bobotPersen ?? 0}%
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[#71809B] dark:text-slate-400">
                              {meta?.deskripsiKomponen}
                            </p>
                            {rowError ? (
                              <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                                {rowError.message}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1">
                            <span className="text-[11px] font-semibold text-slate-500 sm:hidden dark:text-slate-400">
                              Nilai (0–100)
                            </span>
                            <input
                              type="number"
                              inputMode="decimal"
                              min={0}
                              max={100}
                              step="0.01"
                              disabled={isReadOnly}
                              aria-label={`Nilai ${meta?.namaKomponen ?? index + 1}`}
                              aria-invalid={Boolean(rowError)}
                              {...skorRegister}
                              onKeyDown={(event) => {
                                if (["e", "E", "+", "-"].includes(event.key)) {
                                  event.preventDefault();
                                }
                              }}
                              onFocus={(event) => {
                                event.currentTarget.select();
                              }}
                              onChange={(event) => {
                                const rawValue = event.target.value.trim();
                                if (rawValue === "") {
                                  event.target.value = "0";
                                  setValue(`nilaiRubriks.${index}.skor`, 0, {
                                    shouldDirty: true,
                                    shouldValidate: true,
                                  });
                                  setScoreHints((prev) => ({
                                    ...prev,
                                    [index]: {
                                      tone: "info",
                                      text: "Diisi otomatis 0",
                                    },
                                  }));
                                  return;
                                }
                                if (
                                  /^0\d+/.test(rawValue) &&
                                  !rawValue.startsWith("0.")
                                ) {
                                  event.target.value = String(Number(rawValue));
                                }
                                const parsed = Number(event.target.value);
                                if (!Number.isFinite(parsed)) {
                                  event.target.value = "0";
                                  setValue(`nilaiRubriks.${index}.skor`, 0, {
                                    shouldDirty: true,
                                    shouldValidate: true,
                                  });
                                  return;
                                }
                                if (parsed > 100) {
                                  event.target.value = "100";
                                  setValue(`nilaiRubriks.${index}.skor`, 100, {
                                    shouldDirty: true,
                                    shouldValidate: true,
                                  });
                                  setScoreHints((prev) => ({
                                    ...prev,
                                    [index]: {
                                      tone: "warning",
                                      text: "Maks. 100",
                                    },
                                  }));
                                  return;
                                }
                                if (parsed < 0) {
                                  event.target.value = "0";
                                  setValue(`nilaiRubriks.${index}.skor`, 0, {
                                    shouldDirty: true,
                                    shouldValidate: true,
                                  });
                                  return;
                                }
                                setScoreHints((prev) => {
                                  if (!prev[index]) return prev;
                                  const next = { ...prev };
                                  delete next[index];
                                  return next;
                                });
                                skorRegister.onChange(event);
                              }}
                              className="h-11 w-28 rounded-xl border border-[#D8DFEE] bg-white px-3 text-center text-sm font-bold text-[#14213D] tabular-nums outline-none transition focus:border-[#0300B7] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:disabled:bg-slate-800"
                            />
                            {rowHint ? (
                              <span
                                className={cn(
                                  "text-[10px] font-semibold",
                                  rowHint.tone === "warning"
                                    ? "text-amber-600 dark:text-amber-400"
                                    : "text-slate-500 dark:text-slate-400",
                                )}
                              >
                                {rowHint.text}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Catatan Dosen */}
                  <div className="mt-4">
                    <label
                      htmlFor="drawer-catatan-dosen"
                      className="mb-1.5 block text-xs font-bold text-[#4E5A73] dark:text-slate-300"
                    >
                      Catatan Dosen Pengampu (opsional)
                    </label>
                    <textarea
                      id="drawer-catatan-dosen"
                      rows={3}
                      disabled={isReadOnly}
                      placeholder="Berikan catatan singkat hasil audit bukti pendukung atau apresiasi kinerja mahasiswa..."
                      {...register("catatanDosenPengampu")}
                      className="w-full rounded-2xl border border-[#E7EBF6] bg-[#FBFCFF] px-3.5 py-2.5 text-xs font-medium text-[#14213D] outline-none transition placeholder:text-slate-400 focus:border-[#0300B7] focus:bg-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-blue-400"
                    />
                  </div>
                </section>
              </div>
            )}
          </div>

          {/* Sticky Bottom Footer: Live Grade + Action Buttons */}
          {data ? (
            <footer className="flex shrink-0 flex-col gap-3 border-t border-[#E1E5F2] bg-white px-4 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex min-w-0 items-center justify-between gap-3 sm:justify-start">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div
                    className={cn(
                      "flex h-11 min-w-[44px] shrink-0 items-center justify-center rounded-2xl px-3 font-heading text-base font-extrabold tabular-nums",
                      gradeBadgeToneClass,
                    )}
                    title={
                      displayedLetterGrade
                        ? `Grade UPI: ${displayedLetterGrade}`
                        : "Belum ada nilai rubrik"
                    }
                  >
                    {displayedLetterGrade ?? (
                      <Award className="h-5 w-5" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-semibold text-[#71809B] dark:text-slate-400">
                      Estimasi Nilai Akhir (Skala UPI)
                    </p>
                    {displayedFinalScore !== null ? (
                      <p className="text-sm font-bold text-[#14213D] tabular-nums dark:text-white">
                        {displayedFinalScore.toFixed(2)}{" "}
                        <span className="text-xs font-medium text-[#71809B] dark:text-slate-400">
                          {displayedBobotMutu !== null
                            ? `· Mutu ${displayedBobotMutu.toFixed(1)}`
                            : ""}
                        </span>
                      </p>
                    ) : (
                      <p className="truncate text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Isi nilai rubrik untuk melihat grade
                      </p>
                    )}
                  </div>
                </div>

                {/* Mobile Prev/Next */}
                {orderedIds.length > 1 ? (
                  <div className="flex shrink-0 items-center gap-1 sm:hidden">
                    <button
                      type="button"
                      disabled={!prevId}
                      onClick={() => prevId && onSelectKonversiId(prevId)}
                      aria-label="Sebelumnya"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="px-1 text-[11px] font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                      {currentIndex + 1}/{orderedIds.length}
                    </span>
                    <button
                      type="button"
                      disabled={!nextId}
                      onClick={() => nextId && onSelectKonversiId(nextId)}
                      aria-label="Berikutnya"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                ) : null}
              </div>

              {isReadOnly ? (
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <div className="inline-flex items-center justify-center gap-2 rounded-full bg-[#E2F7EE] px-4 py-2.5 text-xs font-bold text-[#197552] dark:bg-emerald-950/60 dark:text-emerald-300">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {data.isLocked
                        ? "Nilai dipublikasikan & dikunci"
                        : "Mode baca saja"}
                    </span>
                  </div>
                  {data.canUnpublish ? (
                    <button
                      type="button"
                      disabled={unpublishMutation.isPending}
                      onClick={() => setUnpublishConfirmOpen(true)}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-4 text-xs font-bold text-amber-800 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-950/80"
                    >
                      <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {unpublishMutation.isPending
                          ? "Membuka..."
                          : "Batalkan Publikasi"}
                      </span>
                    </button>
                  ) : null}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
                  <button
                    type="button"
                    disabled={
                      saveDraftMutation.isPending || publishMutation.isPending
                    }
                    onClick={() => {
                      void handleSubmit(handleSaveDraft)();
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#E1E5F2] bg-white px-4 text-xs font-bold text-[#14213D] transition hover:border-[#0300B7] hover:text-[#0300B7] disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-blue-400 dark:hover:text-blue-400"
                  >
                    {saveDraftMutation.isPending
                      ? "Menyimpan..."
                      : "Simpan Draf"}
                  </button>
                  <button
                    type="button"
                    disabled={
                      saveDraftMutation.isPending || publishMutation.isPending
                    }
                    onClick={() => {
                      void handleSubmit(handleRequestPublish)();
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#0300B7] px-5 text-xs font-bold text-white shadow-xs transition hover:bg-[#020096] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {publishMutation.isPending
                      ? "Mempublikasikan..."
                      : "Publikasikan"}
                  </button>
                </div>
              )}
            </footer>
          ) : null}
        </div>
      </div>

      {data ? (
        <PenilaianBuktiModal
          mode={buktiModalMode}
          mahasiswaNama={data.mahasiswa.nama}
          buktiPendukung={data.buktiPendukung}
          canValidateLogbook={data.canEvaluate}
          onClose={() => setBuktiModalMode(null)}
        />
      ) : null}

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />

      {data ? (
        <PublishPenilaianDialog
          isOpen={publishConfirmOpen}
          mahasiswaNama={data.mahasiswa.nama}
          mataKuliahLabel={`${data.matakuliah.kodeMk} ${data.matakuliah.namaMk}`}
          finalScore={displayedFinalScore}
          letterGrade={displayedLetterGrade}
          bobotMutu={displayedBobotMutu}
          buktiPendukung={data.buktiPendukung}
          isLoading={publishMutation.isPending}
          onConfirm={() => {
            void handleConfirmPublish();
          }}
          onClose={() => setPublishConfirmOpen(false)}
        />
      ) : null}

      <ConfirmDialog
        isOpen={unpublishConfirmOpen}
        title="Batalkan publikasi nilai?"
        description="Status nilai akan dikembalikan menjadi draf dan disembunyikan sementara dari mahasiswa. Skor rubrik yang tersimpan tetap aman, dan Anda dapat kembali mengedit nilai atau memvalidasi logbook."
        confirmLabel="Ya, batalkan publikasi"
        cancelLabel="Batal"
        tone="danger"
        isLoading={unpublishMutation.isPending}
        onConfirm={() => {
          void handleConfirmUnpublish();
        }}
        onClose={() => setUnpublishConfirmOpen(false)}
      />
    </ModalPortal>
  );
}
