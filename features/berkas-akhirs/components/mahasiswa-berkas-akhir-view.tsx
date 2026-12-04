"use client";

import Link from "next/link";
import { useState } from "react";
import { ConfirmDialog } from "@/components/uis/confirm-dialog";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/uis/page-state";
import { StatusBadge } from "@/components/uis/status-badge";
import { BerkasSlotCard } from "@/features/berkas-akhirs/components/berkas-slot-card";
import { HasilKonversiPanel } from "@/features/berkas-akhirs/components/hasil-konversi-panel";
import {
  useBerkasAkhirQuery,
  useSaveBerkasAkhirDraftMutation,
  useSubmitBerkasAkhirMutation,
} from "@/features/berkas-akhirs/hooks/use-berkas-akhirs";
import type { BerkasSlotKeyType } from "@/features/berkas-akhirs/types/berkas-akhir.type";
import { useUploadFileMutation } from "@/features/uploads/hooks/use-upload-file";
import { getApiErrorMessage } from "@/libs/axios";
import { cn } from "@/utils/cn";

const MAX_PDF_BYTES = 4 * 1024 * 1024;

type SlotDraftField =
  | "loaUrl"
  | "rubrikKonversiUrl"
  | "laporanAkhirUrl"
  | "drafPksUrl"
  | "transkripInstansiUrl"
  | "sertifikatUrl";

const SLOT_FIELD_MAP: Record<BerkasSlotKeyType, SlotDraftField> = {
  loa: "loaUrl",
  rubrikKonversi: "rubrikKonversiUrl",
  laporanAkhir: "laporanAkhirUrl",
  drafPks: "drafPksUrl",
  transkripInstansi: "transkripInstansiUrl",
  sertifikat: "sertifikatUrl",
};

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatSubmittedAt(raw: string | null): string {
  if (!raw) {
    return "";
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return raw;
  }
  return dateTimeFormatter.format(parsed);
}

export function MahasiswaBerkasAkhirView() {
  const { data, isLoading, isError, error, refetch } = useBerkasAkhirQuery();
  const uploadMutation = useUploadFileMutation();
  const saveDraftMutation = useSaveBerkasAkhirDraftMutation();
  const submitMutation = useSubmitBerkasAkhirMutation();

  const [uploadingSlot, setUploadingSlot] = useState<BerkasSlotKeyType | null>(
    null,
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const berkasAkhir = data?.berkasAkhir ?? null;
  const pendataan = data?.pendataan ?? null;
  const isVerifiedPendataan = pendataan?.statusPendataan === "TERVERIFIKASI";

  const handleSelectSlotFile = async (
    slotKey: BerkasSlotKeyType,
    file: File,
  ) => {
    setFeedback(null);

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setFeedback({
        tone: "error",
        text: "Format berkas harus PDF (.pdf).",
      });
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setFeedback({
        tone: "error",
        text: "Ukuran berkas maksimal 4 MB per dokumen.",
      });
      return;
    }

    setUploadingSlot(slotKey);
    try {
      const uploaded = await uploadMutation.mutateAsync({
        file,
        category: "berkas-akhir",
      });
      const fieldName = SLOT_FIELD_MAP[slotKey];
      await saveDraftMutation.mutateAsync({
        [fieldName]: uploaded.fileUrl,
      });
      setFeedback({
        tone: "success",
        text: `Berkas ${uploaded.originalName} berhasil diunggah ke draf.`,
      });
    } catch (err) {
      setFeedback({
        tone: "error",
        text: getApiErrorMessage(err, "Gagal mengunggah berkas PDF."),
      });
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleConfirmFinalSubmit = async () => {
    setFeedback(null);
    try {
      await submitMutation.mutateAsync({});
      setConfirmOpen(false);
      setFeedback({
        tone: "success",
        text: "Seluruh berkas akhir berhasil dikirim ke dosen pembimbing.",
      });
    } catch (err) {
      setConfirmOpen(false);
      setFeedback({
        tone: "error",
        text: getApiErrorMessage(err, "Gagal mengirim berkas akhir."),
      });
    }
  };

  const progresPersen = isVerifiedPendataan ? (berkasAkhir?.progresPersen ?? 0) : 0;
  const jumlahTerunggah = isVerifiedPendataan
    ? (berkasAkhir?.jumlahTerunggah ?? 0)
    : 0;
  const totalSlots = berkasAkhir?.slots.length ?? 6;
  const isEditable = isVerifiedPendataan && (berkasAkhir?.isEditable ?? false);
  const isAlreadySubmitted = berkasAkhir?.statusBerkas === "LENGKAP_DIKIRIM";
  const isReadyToSubmit = berkasAkhir?.isReadyToSubmit ?? false;
  const missingRequirements = berkasAkhir?.missingRequirements ?? [];
  const submittedAt = berkasAkhir?.submittedAt ?? null;
  const canSubmitFinal =
    isEditable && isReadyToSubmit && !submitMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-[28px] font-extrabold tracking-[-0.02em] text-brand-ink dark:text-slate-100">
              Pengumpulan Berkas Akhir
            </h1>
            {isVerifiedPendataan && isAlreadySubmitted ? (
              <StatusBadge tone="success">Lengkap & Dikirim</StatusBadge>
            ) : null}
          </div>
          <p className="mt-0.5 text-[13.5px] text-brand-muted dark:text-slate-400">
            Unggah seluruh dokumen akhir dalam satu proses yang terpusat.
          </p>
        </div>

        <div className="flex items-center gap-3.5 sm:justify-end">
          <span className="text-3xl font-extrabold tracking-tight text-[#09198F] tabular-nums dark:text-blue-400">
            {progresPersen}%
          </span>
          <div className="min-w-[132px]">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6EAF8] dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-[#09198F] transition-all duration-300 dark:bg-blue-500"
                style={{ width: `${progresPersen}%` }}
              />
            </div>
            <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              {jumlahTerunggah} dari {totalSlots} lengkap
            </p>
          </div>
        </div>
      </div>

      <section className="flex items-start gap-3.5 rounded-2xl border border-[#CBEBFB] bg-[#EAF8FE] px-5 py-4 dark:border-sky-900/60 dark:bg-sky-950/40">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#09198F] shadow-xs dark:bg-slate-900 dark:text-blue-400">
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
              d="M12 16V4m0 0l-3.5 3.5M12 4l3.5 3.5M6.5 19.5h11A3.5 3.5 0 0018 12.55a5 5 0 00-9.7-1.4A4 4 0 006.5 19.5z"
            />
          </svg>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            One-Stop Submission
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
            Unggah semua dokumen di sini. Format PDF maksimal 4 MB per berkas.
          </p>
        </div>
      </section>

      {isLoading ? (
        <LoadingStateCard title="Memuat pengumpulan berkas akhir" rows={4} />
      ) : isError ? (
        <ErrorStateCard
          title="Gagal memuat data berkas akhir"
          message={getApiErrorMessage(
            error,
            "Terjadi kendala saat mengambil status berkas akhir Anda.",
          )}
          onRetry={() => void refetch()}
        />
      ) : !isVerifiedPendataan || !berkasAkhir ? (
        <EmptyStateCard
          title="Pengumpulan Berkas Akhir Belum Terbuka"
          description="Pengumpulan berkas akhir hanya dapat dilakukan setelah pengajuan Pendataan Magang Anda pada semester aktif berstatus Terverifikasi."
          action={
            <Link
              href="/mahasiswa/pendataan"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-gradient-to-r from-brand-deep to-brand-royal px-6 py-2.5 text-[13.5px] font-bold text-white shadow-nav-active transition-opacity hover:opacity-95"
            >
              Buka Pendataan Magang
            </Link>
          }
        />
      ) : (
        <>
          {feedback ? (
            <div
              role="status"
              className={cn(
                "rounded-2xl border px-4 py-3 text-sm font-medium",
                feedback.tone === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300",
              )}
            >
              {feedback.text}
            </div>
          ) : null}

          <section
            aria-label="Daftar slot dokumen berkas akhir"
            className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
          >
            {berkasAkhir.slots.map((slot) => (
              <BerkasSlotCard
                key={slot.key}
                slot={slot}
                isEditable={isEditable}
                isUploading={uploadingSlot === slot.key}
                onSelectFile={(slotKey, file) => {
                  void handleSelectSlotFile(slotKey, file);
                }}
              />
            ))}
          </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-[#EAEEF8] bg-white p-5 shadow-card sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isAlreadySubmitted
              ? "Berkas akhir telah dikirim"
              : "Pastikan dokumen sudah benar"}
          </h2>
          {isAlreadySubmitted ? (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Dikirim pada {formatSubmittedAt(submittedAt)}. Dosen pembimbing
              sedang memeriksa kelengkapan dan nilai konversi Anda.
            </p>
          ) : !isVerifiedPendataan ? (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Berkas yang dikirim akan diperiksa oleh dosen pembimbing setelah
              pendataan magang Anda terverifikasi.
            </p>
          ) : missingRequirements.length > 0 ? (
            <p className="mt-0.5 text-xs text-amber-700 dark:text-amber-400">
              Masih perlu dilengkapi: {missingRequirements.join(", ")}.
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Berkas yang dikirim akan diperiksa oleh dosen pembimbing.
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={!canSubmitFinal}
          onClick={() => setConfirmOpen(true)}
          className={cn(
            "inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full px-6 text-sm font-semibold text-white transition",
            canSubmitFinal
              ? "bg-[#09198F] hover:bg-[#071474]"
              : "cursor-not-allowed bg-[#969FD8] dark:bg-slate-700 dark:text-slate-400",
          )}
        >
          {isAlreadySubmitted
            ? "Berkas terkirim"
            : submitMutation.isPending
              ? "Mengirim..."
              : "Kirim seluruh berkas"}
        </button>
      </section>

          <HasilKonversiPanel enabled={isVerifiedPendataan} />
        </>
      )}

      <ConfirmDialog
        isOpen={confirmOpen}
        title="Kirim seluruh berkas akhir?"
        description="Setelah dikirim, berkas akhir dan nilai instansi dikunci untuk diperiksa oleh dosen pembimbing."
        confirmLabel="Ya, kirim sekarang"
        cancelLabel="Periksa ulang"
        tone="primary"
        isLoading={submitMutation.isPending}
        onConfirm={() => {
          void handleConfirmFinalSubmit();
        }}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}
