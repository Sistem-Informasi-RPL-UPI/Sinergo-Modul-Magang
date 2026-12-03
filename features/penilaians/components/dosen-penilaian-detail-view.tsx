"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { ConfirmDialog } from "@/components/uis/confirm-dialog";
import { ErrorStateCard, LoadingStateCard } from "@/components/uis/page-state";
import { StatusBadge } from "@/components/uis/status-badge";
import {
  PenilaianBuktiModal,
  type BuktiModalMode,
} from "@/features/penilaians/components/penilaian-bukti-modal";
import {
  usePenilaianDetailQuery,
  usePublishPenilaianMutation,
  useSavePenilaianDraftMutation,
} from "@/features/penilaians/hooks/use-penilaians";
import {
  penilaianFormSchema,
  type PenilaianFormValues,
} from "@/features/penilaians/schemas/penilaian-form.schema";
import type { PenilaianEvaluationDetailDto } from "@/features/penilaians/types/penilaian.type";
import { getApiErrorMessage } from "@/libs/axios";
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

  const [buktiMode, setBuktiMode] = useState<BuktiModalMode>(null);
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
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

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Link
          href="/dosen/penilaian"
          className="inline-flex min-h-[44px] items-center gap-2 text-[13px] font-bold text-[#09198F] hover:underline"
        >
          <span aria-hidden="true">&larr;</span>
          <span>Kembali ke daftar mahasiswa</span>
        </Link>
        <LoadingStateCard title="Memuat detail evaluasi rubrik konversi" rows={5} />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="space-y-4">
        <Link
          href="/dosen/penilaian"
          className="inline-flex min-h-[44px] items-center gap-2 text-[13px] font-bold text-[#09198F] hover:underline"
        >
          <span aria-hidden="true">&larr;</span>
          <span>Kembali ke daftar mahasiswa</span>
        </Link>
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

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/dosen/penilaian"
          className="inline-flex min-h-[44px] items-center gap-2 text-[13px] font-bold text-[#09198F] hover:underline"
        >
          <span aria-hidden="true">&larr;</span>
          <span>Kembali ke daftar mahasiswa</span>
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-[28px] font-extrabold tracking-[-0.02em] text-brand-ink">
              Penilaian {mahasiswa.nama}
            </h1>
            <p className="mt-0.5 text-[13.5px] text-brand-muted">
              Nilai hanya diberikan untuk mata kuliah {matakuliah.namaMk} yang
              diampu oleh {matakuliah.dosenPengampu.namaBergelar}.
            </p>
          </div>
          <StatusBadge tone={statusBadge.tone}>{statusBadge.label}</StatusBadge>
        </div>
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

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <section className="rounded-[24px] border border-brand-border/75 bg-white p-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#09198F] text-base font-bold text-white">
                  {getInitials(mahasiswa.nama)}
                </div>
                <div>
                  <h2 className="font-heading text-lg font-bold text-brand-ink">
                    {mahasiswa.nama}
                  </h2>
                  <p className="text-xs text-brand-muted">
                    {mahasiswa.nim} · {mahasiswa.prodi}
                  </p>
                </div>
              </div>
              <StatusBadge tone={kesesuaianBadge.tone}>
                {kesesuaianBadge.label}
              </StatusBadge>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-[11px] font-medium text-slate-500">
                  Instansi
                </p>
                <p className="mt-0.5 text-xs font-bold text-brand-ink">
                  {pendataan.namaInstansi}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-[11px] font-medium text-slate-500">Posisi</p>
                <p className="mt-0.5 text-xs font-bold text-brand-ink">
                  {pendataan.posisi}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-[11px] font-medium text-slate-500">
                  Program
                </p>
                <p className="mt-0.5 text-xs font-bold text-brand-ink">
                  {PROGRAM_LABEL_MAP[pendataan.jenisProgram]}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-[11px] font-medium text-slate-500">
                  Periode
                </p>
                <p className="mt-0.5 text-xs font-bold text-brand-ink">
                  {formatShortDate(pendataan.tanggalMulai)} -{" "}
                  {formatShortDate(pendataan.tanggalSelesai)}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-[24px] border border-brand-border/75 bg-white p-6 shadow-card">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#09198F]">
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
                    d="M14 2v6h6"
                  />
                </svg>
              </div>
              <div>
                <h2 className="font-heading text-base font-bold text-brand-ink">
                  Bukti Pendukung Konversi
                </h2>
                <p className="text-xs text-brand-muted">
                  Periksa aktivitas yang relevan sebelum memberikan nilai.
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
              <button
                type="button"
                onClick={() => setBuktiMode("logbook")}
                className="flex min-h-[68px] items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-left transition hover:border-[#09198F] hover:bg-[#F5F7FF]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#09198F] shadow-xs">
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
                        d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-brand-ink">
                      Logbook {matakuliah.namaMk}
                    </p>
                    <p className="text-[11px] text-brand-muted">
                      {buktiPendukung.logbookSummary.totalEntri} entri ·{" "}
                      {buktiPendukung.logbookSummary.tervalidasi} tervalidasi
                    </p>
                  </div>
                </div>
                <span className="text-sm text-slate-400" aria-hidden="true">
                  &gt;
                </span>
              </button>

              <button
                type="button"
                onClick={() => setBuktiMode("berkas")}
                className="flex min-h-[68px] items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-left transition hover:border-[#09198F] hover:bg-[#F5F7FF]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#09198F] shadow-xs">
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
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-brand-ink">
                      Laporan &amp; Berkas Akhir
                    </p>
                    <p className="text-[11px] text-brand-muted">
                      {buktiPendukung.berkasAkhir
                        ? `${buktiPendukung.berkasAkhir.wajibTerunggahCount} dari 5 wajib`
                        : "Belum ada berkas"}
                    </p>
                  </div>
                </div>
                <span className="text-sm text-slate-400" aria-hidden="true">
                  &gt;
                </span>
              </button>

              {buktiPendukung.rubrikKonversiPdfUrl ? (
                <a
                  href={buktiPendukung.rubrikKonversiPdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-[68px] items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-left transition hover:border-[#09198F] hover:bg-[#F5F7FF]"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#09198F] shadow-xs">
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
                          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                        />
                      </svg>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-brand-ink">
                        Rubrik Konversi {matakuliah.namaMk}
                      </p>
                      <p className="text-[11px] text-brand-muted">
                        Buka dokumen PDF pemetaan CPL
                      </p>
                    </div>
                  </div>
                  <span className="text-sm text-slate-400" aria-hidden="true">
                    &gt;
                  </span>
                </a>
              ) : (
                <div className="flex min-h-[68px] items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/40 px-4 py-3 opacity-60">
                  <div>
                    <p className="text-xs font-bold text-slate-600">
                      Rubrik Konversi {matakuliah.namaMk}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      PDF rubrik belum diunggah mahasiswa
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-[24px] border border-brand-border/75 bg-white p-6 shadow-card">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#09198F]">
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
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 14l2 2 4-4"
                  />
                </svg>
              </div>
              <div>
                <h2 className="font-heading text-base font-bold text-brand-ink">
                  Rubrik Penilaian {matakuliah.namaMk}
                </h2>
                <p className="text-xs text-brand-muted">
                  Masukkan nilai 0-100 untuk setiap capaian mata kuliah.
                </p>
              </div>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                    <th className="pb-3 pr-4">Komponen capaian</th>
                    <th className="pb-3 px-4 text-center">Bobot</th>
                    <th className="pb-3 pl-4 text-right">Nilai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {fields.map((field, index) => {
                    const meta = evaluasi.rubrikItems[index];
                    const rowError = errors.nilaiRubriks?.[index]?.skor;
                    return (
                      <tr key={field.id}>
                        <td className="py-4 pr-4">
                          <p className="text-sm font-bold text-brand-ink">
                            {meta?.namaKomponen ?? `Komponen ${index + 1}`}
                          </p>
                          <p className="mt-0.5 text-xs text-brand-muted">
                            {meta?.deskripsiKomponen}
                          </p>
                          {rowError ? (
                            <p className="mt-1 text-xs font-medium text-rose-600">
                              {rowError.message}
                            </p>
                          ) : null}
                        </td>
                        <td className="py-4 px-4 text-center">
                          <span className="text-sm font-bold text-[#09198F]">
                            {meta?.bobotPersen ?? 0}%
                          </span>
                        </td>
                        <td className="py-4 pl-4 text-right">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step="0.01"
                            disabled={isReadOnly}
                            aria-label={`Nilai ${meta?.namaKomponen ?? index + 1}`}
                            {...register(`nilaiRubriks.${index}.skor`, {
                              valueAsNumber: true,
                            })}
                            className="min-h-[44px] w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 text-center text-sm font-bold text-[#09198F] outline-none transition focus:border-[#09198F] focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-5 space-y-1.5 border-t border-slate-100 pt-5">
              <label
                htmlFor="catatanDosenPengampu"
                className="block text-xs font-semibold text-slate-600"
              >
                Catatan dosen pengampu
              </label>
              <textarea
                id="catatanDosenPengampu"
                rows={3}
                disabled={isReadOnly}
                placeholder="Tuliskan catatan evaluasi capaian pembelajaran mahasiswa..."
                {...register("catatanDosenPengampu")}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-800 outline-none transition focus:border-[#09198F] focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              />
              {errors.catatanDosenPengampu ? (
                <p className="text-xs font-medium text-rose-600">
                  {errors.catatanDosenPengampu.message}
                </p>
              ) : null}
            </div>
          </section>
        </div>

        <aside className="rounded-[24px] border border-brand-border/75 bg-white p-6 shadow-card xl:sticky xl:top-6">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#09198F]">
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6"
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
            <p className="mt-3 text-[11px] font-bold tracking-[0.08em] text-[#09198F] uppercase">
              Hasil Konversi
            </p>
            <h2 className="mt-1 font-heading text-lg font-bold text-brand-ink">
              {matakuliah.namaMk}
            </h2>
            <p className="text-xs text-brand-muted">
              {matakuliah.kodeMk} · {evaluasi.sksKonversi} SKS
            </p>

            <div className="mt-5 flex h-28 w-28 flex-col items-center justify-center rounded-full border-[6px] border-[#E6EAF8] bg-[#F8FAFF]">
              <span className="text-3xl font-extrabold text-[#09198F] tabular-nums">
                {displayedFinalScore !== null
                  ? Math.round(displayedFinalScore)
                  : "--"}
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                Nilai akhir
              </span>
            </div>

            <div className="mt-4">
              <StatusBadge tone="success">
                Nilai huruf {displayedLetterGrade ?? "-"}
              </StatusBadge>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-slate-50 p-3 text-center">
              <p className="text-[11px] font-medium text-slate-500">
                Nilai instansi
              </p>
              <p className="mt-1 text-lg font-extrabold text-brand-ink tabular-nums">
                {evaluasi.nilaiInstansiRef ?? "-"}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3 text-center">
              <p className="text-[11px] font-medium text-slate-500">
                Nilai dosen
              </p>
              <p className="mt-1 text-lg font-extrabold text-brand-ink tabular-nums">
                {displayedDosenScore !== null
                  ? Math.round(displayedDosenScore)
                  : "-"}
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#09198F] text-xs font-bold text-white">
              {getInitials(matakuliah.dosenPengampu.namaBergelar)}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">Dinilai oleh</p>
              <p className="truncate text-xs font-bold text-brand-ink">
                {matakuliah.dosenPengampu.namaBergelar}
              </p>
            </div>
          </div>

          {isReadOnly ? (
            <div className="mt-5 rounded-2xl bg-emerald-50 px-4 py-3 text-center text-xs font-semibold text-emerald-800">
              {data.isLocked
                ? "Nilai telah dipublikasikan dan dikunci."
                : "Anda hanya memiliki akses baca untuk mata kuliah ini."}
            </div>
          ) : (
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                disabled={
                  saveDraftMutation.isPending || publishMutation.isPending
                }
                onClick={() => {
                  void handleSubmit(handleSaveDraft)();
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-[#09198F] px-5 text-sm font-semibold text-white transition hover:bg-[#071474] disabled:cursor-not-allowed disabled:opacity-60"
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
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-slate-200 bg-white px-5 text-sm font-semibold text-brand-ink transition hover:border-[#09198F] hover:text-[#09198F] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {publishMutation.isPending
                  ? "Mempublikasikan..."
                  : "Publikasikan nilai"}
              </button>
            </div>
          )}
        </aside>
      </div>

      <PenilaianBuktiModal
        mode={buktiMode}
        mahasiswaNama={data.mahasiswa.nama}
        buktiPendukung={data.buktiPendukung}
        onClose={() => setBuktiMode(null)}
      />

      <ConfirmDialog
        isOpen={publishConfirmOpen}
        title="Publikasikan nilai konversi?"
        description="Setelah dipublikasikan, nilai akhir mahasiswa akan dikunci dan langsung terlihat oleh mahasiswa."
        confirmLabel="Ya, publikasikan"
        cancelLabel="Periksa ulang"
        tone="primary"
        isLoading={publishMutation.isPending}
        onConfirm={() => {
          void handleConfirmPublish();
        }}
        onClose={() => setPublishConfirmOpen(false)}
      />
    </div>
  );
}
