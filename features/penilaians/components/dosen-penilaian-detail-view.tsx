"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  BookOpen,
  ChevronRight,
  FileCheck2,
  FileSpreadsheet,
  ShieldCheck,
  Unlock,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { BackButton } from "@/components/uis/back-button";
import { ConfirmDialog } from "@/components/uis/confirm-dialog";
import {
  FilePreviewModal,
  type FilePreviewData,
} from "@/components/uis/file-preview-modal";
import { ErrorStateCard, LoadingStateCard } from "@/components/uis/page-state";
import { ResponsiveTableScroll } from "@/components/uis/responsive-table-scroll";
import { StatusBadge } from "@/components/uis/status-badge";
import { KelolaRubrikModal } from "@/features/penilaians/components/kelola-rubrik-modal";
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
import { useAdaptiveStickyMaxHeight } from "@/hooks/use-adaptive-sticky-max-height";
import { cn } from "@/utils/cn";
import { evaluateRubricConversion } from "@/utils/grade-converter";

interface DosenPenilaianDetailViewProps {
  konversiId: string;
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
  { label: string; tone: "warning" | "success" | "neutral" }
> = {
  BELUM_DINILAI: { label: "Belum dipublikasikan", tone: "warning" },
  DRAF: { label: "Draf tersimpan", tone: "warning" },
  DIPUBLIKASIKAN: { label: "Sudah dipublikasikan", tone: "success" },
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

export function DosenPenilaianDetailView({
  konversiId,
}: DosenPenilaianDetailViewProps) {
  const { data, isLoading, isError, error, refetch } =
    usePenilaianDetailQuery(konversiId);
  const saveDraftMutation = useSavePenilaianDraftMutation();
  const publishMutation = usePublishPenilaianMutation();
  const unpublishMutation = useUnpublishPenilaianMutation();

  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
  const [unpublishConfirmOpen, setUnpublishConfirmOpen] = useState(false);
  const [rubrikModalOpen, setRubrikModalOpen] = useState(false);
  const [buktiModalMode, setBuktiModalMode] = useState<BuktiModalMode>(null);
  const [previewFile, setPreviewFile] = useState<FilePreviewData | null>(null);
  const [scoreHints, setScoreHints] = useState<
    Record<number, { tone: "info" | "warning"; text: string }>
  >({});
  const [pendingPublishValues, setPendingPublishValues] =
    useState<PenilaianFormValues | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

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
    formState: { errors },
  } = useForm<PenilaianFormValues>({
    resolver: zodResolver(penilaianFormSchema),
    values: formValues,
    resetOptions: {
      keepDirtyValues: true,
    },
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

  const { ref: stickySummaryRef, maxHeightPx: stickySummaryMaxHeight } =
    useAdaptiveStickyMaxHeight<HTMLElement>(32, 106, 1280);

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

  if (isLoading) {
    return (
      <div className="space-y-4">
        <BackButton href="/dosen/penilaian" label="Kembali ke daftar mahasiswa" />
        <LoadingStateCard title="Memuat detail evaluasi rubrik konversi" rows={5} />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="space-y-4">
        <BackButton href="/dosen/penilaian" label="Kembali ke daftar mahasiswa" />
        <ErrorStateCard
          title="Gagal memuat detail penilaian"
          message={getApiErrorMessage(
            error,
            "Data evaluasi konversi mahasiswa tidak dapat dimuat.",
          )}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const { mahasiswa, matakuliah, pendataan, buktiPendukung, evaluasi } = data;
  const berkasAkhir = buktiPendukung.berkasAkhir;
  const logbookSummary = buktiPendukung.logbookSummary;
  const rubrikKonversiPdfUrl = buktiPendukung.rubrikKonversiPdfUrl;
  const berkasComplete = berkasAkhir?.statusBerkas === "LENGKAP_DIKIRIM";
  const isReadOnly = data.isLocked || !data.canEvaluate;
  const kesesuaianBadge = KESESUAIAN_BADGE_MAP[evaluasi.tingkatKesesuaian];
  const statusBadge = PENILAIAN_STATUS_BADGE_MAP[evaluasi.statusPenilaian];

  const displayedFinalScore =
    evaluasi.statusPenilaian === "DIPUBLIKASIKAN"
      ? evaluasi.nilaiAkhir
      : (previewConversion?.nilaiAkhir ?? evaluasi.nilaiAkhir);
  const displayedDosenScore =
    evaluasi.statusPenilaian === "DIPUBLIKASIKAN"
      ? evaluasi.nilaiDosen
      : (previewConversion?.nilaiDosen ?? evaluasi.nilaiDosen);
  const displayedLetterGrade =
    evaluasi.statusPenilaian === "DIPUBLIKASIKAN"
      ? evaluasi.nilaiHuruf
      : (previewConversion?.nilaiHuruf ?? evaluasi.nilaiHuruf);
  const displayedBobotMutu =
    evaluasi.statusPenilaian === "DIPUBLIKASIKAN"
      ? evaluasi.bobotMutu
      : (previewConversion?.bobotMutu ?? evaluasi.bobotMutu);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <BackButton href="/dosen/penilaian" label="Kembali ke daftar mahasiswa" />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-[22px] font-medium tracking-tight text-slate-900 sm:text-[26px] md:text-[28px] dark:text-white">
              Penilaian {mahasiswa.nama}
            </h1>
            <p className="mt-0.5 text-[13.5px] text-slate-500 dark:text-slate-400">
              Nilai hanya diberikan untuk mata kuliah {matakuliah.namaMk} yang
              diampu oleh {matakuliah.dosenPengampu.namaBergelar}.
            </p>
          </div>
          <StatusBadge
            tone={statusBadge.tone}
            className="self-start sm:self-center"
          >
            {statusBadge.label}
          </StatusBadge>
        </div>
      </div>

      {feedback ? (
        <div
          role="status"
          className={cn(
            "rounded-2xl border px-4 py-3 text-sm font-medium",
            feedback.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
          )}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <section className="rounded-[24px] border border-brand-border/75 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#09198F] text-base font-bold text-white">
                  {getInitials(mahasiswa.nama)}
                </div>
                <div>
                  <h2 className="font-heading text-lg font-medium text-brand-ink dark:text-slate-100">
                    {mahasiswa.nama}
                  </h2>
                  <p className="text-xs text-brand-muted dark:text-slate-400">
                    {mahasiswa.nim} · {mahasiswa.prodi}
                  </p>
                </div>
              </div>
              <StatusBadge tone={kesesuaianBadge.tone}>
                {kesesuaianBadge.label}
              </StatusBadge>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Instansi
                </p>
                <p className="mt-0.5 text-xs font-bold text-brand-ink dark:text-slate-100">
                  {pendataan.namaInstansi}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Posisi</p>
                <p className="mt-0.5 text-xs font-bold text-brand-ink dark:text-slate-100">
                  {pendataan.posisi}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Program
                </p>
                <p className="mt-0.5 text-xs font-bold text-brand-ink dark:text-slate-100">
                  {PROGRAM_LABEL_MAP[pendataan.jenisProgram]}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Periode
                </p>
                <p className="mt-0.5 text-xs font-bold text-brand-ink dark:text-slate-100">
                  {formatShortDate(pendataan.tanggalMulai)} -{" "}
                  {formatShortDate(pendataan.tanggalSelesai)}
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Dosen Pembimbing (Dosen Wali)
                </p>
                <p className="mt-0.5 text-xs font-bold text-brand-ink dark:text-slate-100">
                  {pendataan.dosenPembimbing.namaBergelar}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Pembimbing Lapangan
                </p>
                <p className="mt-0.5 text-xs font-bold text-brand-ink dark:text-slate-100">
                  {pendataan.pembimbingLapangan || "-"}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-[20px] border border-[#E1E5F2]/85 bg-white p-4 shadow-[0_10px_18px_rgba(32,45,104,0.07)] sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[#EEF2FF] text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-400">
                  <ShieldCheck className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-heading text-base font-medium text-[#14213D] dark:text-slate-100">
                    Bukti Pendukung &amp; Dokumen SK
                  </h2>
                  <p className="text-xs text-[#71809B] dark:text-slate-400">
                    Tinjau logbook, berkas akhir, transkrip instansi, dan SK terkait sebelum menetapkan nilai.
                  </p>
                </div>
              </div>
              {evaluasi.nilaiInstansiRef !== null ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1.5 text-xs font-bold text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-300">
                  Nilai Instansi: {evaluasi.nilaiInstansiRef.toFixed(2)}
                </span>
              ) : null}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
              <button
                type="button"
                onClick={() => setBuktiModalMode("logbook")}
                className="group flex min-h-[78px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left transition hover:border-[#09198F] hover:bg-[#F5F7FF] dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-blue-400 dark:hover:bg-slate-800"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-400">
                    <BookOpen className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-brand-ink dark:text-slate-100">
                      Logbook Kegiatan
                    </p>
                    <p className="mt-0.5 text-[11px] text-brand-muted dark:text-slate-400">
                      {logbookSummary.totalEntri} entri catatan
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
                    <FileCheck2 className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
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
                      title: `Logbook Kegiatan (PDF) · ${mahasiswa.nama}`,
                      fileName: `Logbook_${mahasiswa.nama}.pdf`,
                    })
                  }
                  className="group flex min-h-[78px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left transition hover:border-[#09198F] hover:bg-[#F5F7FF] dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-blue-400 dark:hover:bg-slate-800"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-400">
                      <FileSpreadsheet className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-brand-ink dark:text-slate-100">
                        Logbook Kegiatan (PDF)
                      </p>
                      <p className="mt-0.5 text-[11px] text-brand-muted dark:text-slate-400">
                        Buka dokumen PDF
                      </p>
                    </div>
                  </div>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#09198F] dark:group-hover:text-blue-400"
                    aria-hidden="true"
                  />
                </button>
              ) : (
                <div className="flex min-h-[78px] items-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/30">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                    <FileSpreadsheet className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      Logbook Kegiatan (PDF)
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                      Belum diunggah
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-[20px] border border-[#E1E5F2]/85 bg-white p-4 shadow-[0_10px_18px_rgba(32,45,104,0.07)] sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[#EDEDFF] dark:bg-blue-950/60">
                  <img
                    src="/assets/icons/penilaian/rubrik-penilaian.svg"
                    alt=""
                    width={20}
                    height={20}
                    className="h-5 w-5 object-contain dark:brightness-0 dark:invert"
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <h2 className="font-heading text-base font-medium text-[#14213D] dark:text-slate-100">
                    Rubrik Penilaian {matakuliah.namaMk}
                  </h2>
                  <p className="text-xs text-[#71809B] dark:text-slate-400">
                    Masukkan nilai 0–100 untuk setiap capaian mata kuliah.
                  </p>
                </div>
              </div>

              {!isReadOnly ? (
                <button
                  type="button"
                  onClick={() => setRubrikModalOpen(true)}
                  className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-full border border-[#0300B7] bg-white px-4 text-xs font-semibold text-[#0300B7] transition hover:bg-[#F2F5FF] dark:border-blue-400 dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-slate-700"
                >
                  Atur Kompetensi &amp; Bobot Rubrik
                </button>
              ) : null}
            </div>

            <ResponsiveTableScroll className="mt-5">
              <table className="w-full min-w-[540px] border-collapse text-left">
                <thead>
                  <tr className="bg-[#F2F5FF] text-[11px] font-bold text-[#71809B] dark:bg-slate-800/70 dark:text-slate-400">
                    <th className="rounded-l-xl px-4 py-3 text-left">
                      Komponen capaian
                    </th>
                    <th className="w-24 px-4 py-3 text-left">Bobot</th>
                    <th className="w-32 rounded-r-xl px-4 py-3 text-left">
                      Nilai
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7EBF6] dark:divide-slate-800">
                  {fields.map((field, index) => {
                    const meta = evaluasi.rubrikItems[index];
                    const rowError = errors.nilaiRubriks?.[index]?.skor;
                    const rowHint = scoreHints[index];
                    const skorRegister = register(`nilaiRubriks.${index}.skor`, {
                      valueAsNumber: true,
                    });
                    return (
                      <tr key={field.id}>
                        <td className="px-4 py-4 align-middle">
                          <p className="text-sm font-bold text-[#14213D] dark:text-slate-100">
                            {meta?.namaKomponen ?? `Komponen ${index + 1}`}
                          </p>
                          <p className="mt-0.5 text-xs text-[#71809B] dark:text-slate-400">
                            {meta?.deskripsiKomponen}
                          </p>
                          {rowError ? (
                            <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                              {rowError.message}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-4 text-left align-middle">
                          <span className="text-sm font-bold text-[#0300B7] tabular-nums dark:text-blue-400">
                            {meta?.bobotPersen ?? 0}%
                          </span>
                        </td>
                        <td className="px-4 py-4 text-left align-middle">
                          <div className="group relative inline-flex flex-col items-start">
                            {!isReadOnly ? (
                              <span
                                role="tooltip"
                                className="pointer-events-none absolute -top-7 left-0 z-10 whitespace-nowrap rounded-md bg-[#14213D] px-2 py-0.5 text-[10px] font-semibold text-white opacity-0 shadow-sm transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 dark:bg-slate-700"
                              >
                                Angka 0–100
                              </span>
                            ) : null}
                            <input
                              type="number"
                              inputMode="decimal"
                              min={0}
                              max={100}
                              step="0.01"
                              disabled={isReadOnly}
                              aria-label={`Nilai ${meta?.namaKomponen ?? index + 1} (0 sampai 100)`}
                              aria-describedby={`nilai-hint-${index}`}
                              aria-invalid={Boolean(rowError)}
                              title="Masukkan angka antara 0 sampai 100"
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

                                // Hapus leading zero seperti "08" -> "8" (kecuali "0." desimal)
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
                                  setScoreHints((prev) => ({
                                    ...prev,
                                    [index]: {
                                      tone: "warning",
                                      text: "Min. 0",
                                    },
                                  }));
                                  return;
                                }

                                setScoreHints((prev) => {
                                  if (!prev[index]) {
                                    return prev;
                                  }
                                  const next = { ...prev };
                                  delete next[index];
                                  return next;
                                });
                                void skorRegister.onChange(event);
                              }}
                              onBlur={(event) => {
                                const rawValue = event.target.value.trim();
                                const parsed = Number(rawValue);
                                if (
                                  rawValue === "" ||
                                  !Number.isFinite(parsed)
                                ) {
                                  event.target.value = "0";
                                  setValue(`nilaiRubriks.${index}.skor`, 0, {
                                    shouldDirty: true,
                                    shouldValidate: true,
                                  });
                                } else if (parsed > 100) {
                                  event.target.value = "100";
                                  setValue(`nilaiRubriks.${index}.skor`, 100, {
                                    shouldDirty: true,
                                    shouldValidate: true,
                                  });
                                } else if (parsed < 0) {
                                  event.target.value = "0";
                                  setValue(`nilaiRubriks.${index}.skor`, 0, {
                                    shouldDirty: true,
                                    shouldValidate: true,
                                  });
                                }
                                void skorRegister.onBlur(event);
                              }}
                              className={cn(
                                "min-h-[40px] w-20 rounded-[10px] border bg-[#FBFCFF] px-2.5 text-center text-sm font-bold text-[#0300B7] tabular-nums outline-none transition focus:bg-white focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-800 dark:text-blue-400 dark:focus:bg-slate-800",
                                rowError
                                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                                  : "border-[#E7EBF6] focus:border-[#0300B7] focus:ring-[#0300B7]/10 dark:border-slate-700 dark:focus:border-blue-400",
                              )}
                            />
                            <span
                              id={`nilai-hint-${index}`}
                              className={cn(
                                "mt-1 text-[10px] font-medium leading-none",
                                rowError
                                  ? "text-rose-600 dark:text-rose-400"
                                  : rowHint?.tone === "warning"
                                    ? "text-amber-600 dark:text-amber-400"
                                    : "text-[#71809B] dark:text-slate-400",
                              )}
                            >
                              {rowError
                                ? "0–100"
                                : (rowHint?.text ?? "0–100")}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </ResponsiveTableScroll>

            <div className="mt-5 space-y-2 border-t border-[#E7EBF6] pt-5 dark:border-slate-800">
              <label
                htmlFor="catatanDosenPengampu"
                className="block text-xs font-bold text-[#4E5A73] dark:text-slate-300"
              >
                Catatan dosen pengampu
              </label>
              <textarea
                id="catatanDosenPengampu"
                rows={3}
                disabled={isReadOnly}
                placeholder="Tuliskan catatan evaluasi capaian pembelajaran mahasiswa..."
                {...register("catatanDosenPengampu")}
                className="w-full resize-none rounded-[12px] border border-[#E7EBF6] bg-[#FBFCFF] p-3.5 text-sm text-[#14213D] outline-none transition focus:border-[#0300B7] focus:bg-white focus:ring-2 focus:ring-[#0300B7]/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400 dark:focus:bg-slate-800"
              />
              {errors.catatanDosenPengampu ? (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {errors.catatanDosenPengampu.message}
                </p>
              ) : null}
            </div>
          </section>
        </div>

        <div className="min-w-0 xl:h-full">
          <aside
            ref={stickySummaryRef}
            style={
              stickySummaryMaxHeight
                ? { maxHeight: `${stickySummaryMaxHeight}px` }
                : undefined
            }
            className="flex flex-col rounded-[20px] border border-[#E1E5F2]/85 bg-white p-6 shadow-[0_10px_18px_rgba(32,45,104,0.07)] xl:sticky xl:top-[106px] xl:h-full xl:min-h-fit dark:border-slate-800 dark:bg-slate-900"
          >
          <div className="flex flex-col items-center text-center">
            <div className="flex h-[50px] w-[50px] items-center justify-center rounded-[16px] bg-[linear-gradient(145deg,#DFF4FF_6%,#EEEBFF_94%)] dark:bg-none dark:bg-blue-950/60">
              <img
                src="/assets/icons/penilaian/hasil-konversi-book.svg"
                alt=""
                width={25}
                height={25}
                className="h-[25px] w-[25px] object-contain dark:brightness-0 dark:invert"
                aria-hidden="true"
              />
            </div>
            <p className="mt-3.5 text-[10.5px] font-extrabold tracking-[0.14em] text-[#0300B7] uppercase dark:text-blue-400">
              Hasil Konversi
            </p>
            <h2 className="mt-1.5 font-heading text-lg font-medium leading-snug text-[#14213D] dark:text-slate-100">
              {matakuliah.namaMk}
            </h2>
            <p className="mt-0.5 text-xs text-[#71809B] dark:text-slate-400">
              {matakuliah.kodeMk} · {evaluasi.sksKonversi} SKS
            </p>

            <div className="mt-5 flex h-[116px] w-[116px] flex-col items-center justify-center rounded-full border-[9px] border-[#E5E5FF] bg-white dark:border-indigo-950/80 dark:bg-slate-900">
              <span className="font-heading text-[32px] font-bold leading-none text-[#0300B7] tabular-nums dark:text-blue-400">
                {displayedFinalScore !== null
                  ? Math.round(displayedFinalScore)
                  : "--"}
              </span>
              <span className="mt-1.5 text-[11px] font-medium text-[#71809B] dark:text-slate-400">
                Nilai akhir
              </span>
            </div>

            <div className="mt-4">
              <span className="inline-flex items-center rounded-full bg-[#E2F7EE] px-3.5 py-1.5 text-xs font-bold text-[#197552] dark:bg-emerald-950/60 dark:text-emerald-300">
                Nilai huruf {displayedLetterGrade ?? "-"}
              </span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <div className="rounded-[12px] bg-[#F2F5FF] p-3 text-center dark:bg-slate-800/60">
              <p className="text-[11px] font-medium text-[#71809B] dark:text-slate-400">
                Nilai instansi
              </p>
              <p className="mt-1 text-base font-bold text-[#14213D] tabular-nums dark:text-slate-100">
                {evaluasi.nilaiInstansiRef ?? "-"}
              </p>
            </div>
            <div className="rounded-[12px] bg-[#F2F5FF] p-3 text-center dark:bg-slate-800/60">
              <p className="text-[11px] font-medium text-[#71809B] dark:text-slate-400">
                Nilai dosen
              </p>
              <p className="mt-1 text-base font-bold text-[#14213D] tabular-nums dark:text-slate-100">
                {displayedDosenScore !== null
                  ? Math.round(displayedDosenScore)
                  : "-"}
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3 border-y border-[#E7EBF6] py-3.5 dark:border-slate-800">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[linear-gradient(135deg,#0300B7_0%,#6865FF_100%)] text-xs font-bold text-white">
              {getInitials(matakuliah.dosenPengampu.namaBergelar)}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-[#71809B] dark:text-slate-400">
                Dinilai oleh
              </p>
              <p className="truncate text-xs font-bold text-[#14213D] dark:text-slate-100">
                {matakuliah.dosenPengampu.namaBergelar}
              </p>
            </div>
          </div>

          {isReadOnly ? (
            <div className="mt-5 space-y-2.5 xl:mt-auto xl:pt-3">
              <div className="rounded-2xl bg-[#E2F7EE] px-4 py-3 text-center text-xs font-semibold text-[#197552] dark:bg-emerald-950/60 dark:text-emerald-300">
                {data.isLocked
                  ? "Nilai telah dipublikasikan dan dikunci."
                  : "Anda hanya memiliki akses baca untuk mata kuliah ini."}
              </div>
              {data.canUnpublish ? (
                <button
                  type="button"
                  disabled={unpublishMutation.isPending}
                  onClick={() => setUnpublishConfirmOpen(true)}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-5 text-xs font-bold text-amber-800 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-950/80"
                >
                  <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {unpublishMutation.isPending
                      ? "Membuka kunci..."
                      : "Batalkan Publikasi"}
                  </span>
                </button>
              ) : null}
            </div>
          ) : (
            <div className="mt-5 space-y-2.5 xl:mt-auto xl:pt-5">
              <button
                type="button"
                disabled={
                  saveDraftMutation.isPending || publishMutation.isPending
                }
                onClick={() => {
                  void handleSubmit(handleSaveDraft)();
                }}
                className="inline-flex min-h-[42px] w-full items-center justify-center rounded-full bg-[#0300B7] px-5 text-xs font-bold text-white transition hover:bg-[#020096] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saveDraftMutation.isPending
                  ? "Menyimpan..."
                  : "Simpan sebagai draf"}
              </button>
              <button
                type="button"
                disabled={
                  saveDraftMutation.isPending || publishMutation.isPending
                }
                onClick={() => {
                  void handleSubmit(handleRequestPublish)();
                }}
                className="inline-flex min-h-[42px] w-full items-center justify-center rounded-full border border-[#E7EBF6] bg-white px-5 text-xs font-bold text-[#14213D] transition hover:border-[#0300B7] hover:text-[#0300B7] disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-blue-400 dark:hover:text-blue-400"
              >
                {publishMutation.isPending
                  ? "Mempublikasikan..."
                  : "Publikasikan nilai"}
              </button>
            </div>
          )}
          </aside>
        </div>
      </div>

      <KelolaRubrikModal
        matakuliahId={rubrikModalOpen ? matakuliah.id : null}
        onClose={() => setRubrikModalOpen(false)}
      />

      <PenilaianBuktiModal
        mode={buktiModalMode}
        mahasiswaNama={mahasiswa.nama}
        buktiPendukung={buktiPendukung}
        canValidateLogbook={data.canEvaluate}
        onClose={() => setBuktiModalMode(null)}
      />

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />

      <PublishPenilaianDialog
        isOpen={publishConfirmOpen}
        mahasiswaNama={mahasiswa.nama}
        mataKuliahLabel={`${matakuliah.kodeMk} ${matakuliah.namaMk}`}
        finalScore={displayedFinalScore}
        letterGrade={displayedLetterGrade}
        bobotMutu={displayedBobotMutu}
        buktiPendukung={buktiPendukung}
        isLoading={publishMutation.isPending}
        onConfirm={() => {
          void handleConfirmPublish();
        }}
        onClose={() => setPublishConfirmOpen(false)}
      />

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
    </div>
  );
}
