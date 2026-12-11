"use client";

import Image from "next/image";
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
import { PanduanBerkasAkhirPanel } from "@/features/berkas-akhirs/components/panduan-berkas-akhir-panel";
import {
  useBerkasAkhirQuery,
  useSaveBerkasAkhirDraftMutation,
  useSubmitBerkasAkhirMutation,
  useSyncLogbookToBerkasAkhirMutation,
} from "@/features/berkas-akhirs/hooks/use-berkas-akhirs";
import type { BerkasSlotKeyType } from "@/features/berkas-akhirs/types/berkas-akhir.type";
import { useUploadFileMutation } from "@/features/uploads/hooks/use-upload-file";
import { getApiErrorMessage } from "@/libs/axios";
import type { UploadCategoryType } from "@/types";
import { cn } from "@/utils/cn";

const MAX_DOC_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const MAX_VIDEO_DURATION_SECONDS = 10 * 60;

type SlotDraftField =
  | "loaUrl"
  | "rubrikKonversiUrl"
  | "laporanAkhirUrl"
  | "drafPksUrl"
  | "transkripInstansiUrl"
  | "presentasiUrl"
  | "sertifikatUrl";

const SLOT_FIELD_MAP: Record<BerkasSlotKeyType, SlotDraftField> = {
  loa: "loaUrl",
  logbook: "rubrikKonversiUrl",
  laporanMbkm: "laporanAkhirUrl",
  drafPks: "drafPksUrl",
  transkripInstansi: "transkripInstansiUrl",
  presentasi: "presentasiUrl",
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

function readVideoDurationSeconds(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(Number.isFinite(video.duration) ? video.duration : null);
    };
    video.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    video.src = objectUrl;
  });
}

export function MahasiswaBerkasAkhirView() {
  const { data, isLoading, isError, error, refetch } = useBerkasAkhirQuery();
  const uploadMutation = useUploadFileMutation();
  const saveDraftMutation = useSaveBerkasAkhirDraftMutation();
  const submitMutation = useSubmitBerkasAkhirMutation();
  const syncLogbookMutation = useSyncLogbookToBerkasAkhirMutation();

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

    const lowerName = file.name.toLowerCase();
    let uploadCategory: UploadCategoryType = "berkas-akhir";

    if (slotKey === "presentasi") {
      const isMp4 = file.type === "video/mp4" || lowerName.endsWith(".mp4");
      if (!isMp4) {
        setFeedback({
          tone: "error",
          text: "Rekaman presentasi wajib berformat video MP4 (.mp4).",
        });
        return;
      }
      if (file.size > MAX_VIDEO_BYTES) {
        setFeedback({
          tone: "error",
          text: "Ukuran video rekaman presentasi maksimal 50 MB.",
        });
        return;
      }
      const durationSeconds = await readVideoDurationSeconds(file);
      if (
        durationSeconds !== null &&
        durationSeconds > MAX_VIDEO_DURATION_SECONDS
      ) {
        setFeedback({
          tone: "error",
          text: "Durasi video rekaman presentasi melebihi batas maksimum 10 menit.",
        });
        return;
      }
      uploadCategory = "berkas-akhir-video";
    } else if (slotKey === "drafPks") {
      const isPdfOrDocx =
        file.type === "application/pdf" ||
        file.type ===
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
        lowerName.endsWith(".pdf") ||
        lowerName.endsWith(".docx");
      if (!isPdfOrDocx) {
        setFeedback({
          tone: "error",
          text: "Draft PKS wajib berformat DOCX (.docx) atau PDF (.pdf).",
        });
        return;
      }
      if (file.size > MAX_DOC_BYTES) {
        setFeedback({
          tone: "error",
          text: "Ukuran berkas Draft PKS maksimal 10 MB.",
        });
        return;
      }
    } else {
      const isPdf =
        file.type === "application/pdf" || lowerName.endsWith(".pdf");
      if (!isPdf) {
        setFeedback({
          tone: "error",
          text: "Format berkas harus PDF (.pdf).",
        });
        return;
      }
      if (file.size > MAX_DOC_BYTES) {
        setFeedback({
          tone: "error",
          text: "Ukuran berkas maksimal 10 MB per dokumen.",
        });
        return;
      }
    }

    setUploadingSlot(slotKey);
    try {
      const uploaded = await uploadMutation.mutateAsync({
        file,
        category: uploadCategory,
      });
      const fieldName = SLOT_FIELD_MAP[slotKey];
      const updated = await saveDraftMutation.mutateAsync({
        [fieldName]: uploaded.fileUrl,
      });
      const convertedName =
        updated.berkasAkhir?.slots.find((s) => s.key === slotKey)
          ?.displayFileName ?? uploaded.originalName;
      setFeedback({
        tone: "success",
        text: `Berkas ${convertedName} berhasil diunggah ke draf.`,
      });
    } catch (err) {
      setFeedback({
        tone: "error",
        text: getApiErrorMessage(err, "Gagal mengunggah berkas."),
      });
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSyncLogbook = async () => {
    setFeedback(null);
    try {
      await syncLogbookMutation.mutateAsync();
      setFeedback({
        tone: "success",
        text: "Logbook kegiatan berhasil diekspor ke PDF dan disinkronkan ke slot 02.",
      });
    } catch (err) {
      setFeedback({
        tone: "error",
        text: getApiErrorMessage(
          err,
          "Gagal menyinkronkan logbook kegiatan ke berkas akhir.",
        ),
      });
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

  const progresPersen = isVerifiedPendataan
    ? (berkasAkhir?.progresPersen ?? 0)
    : 0;
  const jumlahTerunggah = isVerifiedPendataan
    ? (berkasAkhir?.jumlahTerunggah ?? 0)
    : 0;
  const totalSlots = berkasAkhir?.slots.length ?? 7;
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
            <h1 className="font-heading text-[22px] font-medium tracking-tight text-slate-900 sm:text-[26px] md:text-[28px] dark:text-white">
              Pengumpulan Berkas Akhir
            </h1>
            {isVerifiedPendataan && isAlreadySubmitted ? (
              <StatusBadge tone="success">Lengkap & Dikirim</StatusBadge>
            ) : null}
          </div>
          <p className="mt-0.5 text-[13.5px] text-slate-500 dark:text-slate-400">
            Unggah seluruh dokumen akhir MBKM / P3NK dalam satu proses yang
            terpusat.
          </p>
        </div>

        <div className="flex w-full items-center gap-3.5 sm:w-auto sm:justify-end">
          <span className="text-[28px] font-extrabold leading-none tracking-tight text-[#09198F] tabular-nums dark:text-blue-400 sm:text-3xl">
            {progresPersen}%
          </span>
          <div className="min-w-[132px] flex-1 sm:flex-initial">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6EAF8] dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-[#09198F] transition-all duration-300 dark:bg-blue-500"
                style={{ width: `${progresPersen}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs font-medium leading-none text-slate-500 dark:text-slate-400">
              {jumlahTerunggah} dari {totalSlots} lengkap
            </p>
          </div>
        </div>
      </div>

      <section className="flex items-center gap-3 rounded-[16px] border border-transparent bg-[#E6F6FF] px-[18px] py-[14px] dark:border-sky-900/60 dark:bg-sky-950/40">
        <div
          aria-hidden="true"
          className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[12px] bg-white dark:bg-slate-900"
        >
          <Image
            src="/assets/icons/berkas-akhir/cloud-upload.svg"
            alt=""
            width={21}
            height={21}
            className="h-[21px] w-[21px] shrink-0 dark:brightness-0 dark:invert"
          />
        </div>
        <div>
          <h2 className="text-sm font-bold text-[#14213D] dark:text-slate-100">
            One-Stop Submission (6 Berkas Wajib + 1 Opsional)
          </h2>
          <p className="mt-0.5 text-xs text-[#71809B] dark:text-slate-400">
            Ikuti format subject file pada tiap kartu: PDF (maks. 10 MB),
            DOCX/PDF untuk Draft PKS, serta video MP4 (maks. 10 menit / 50 MB)
            untuk rekaman presentasi.
          </p>
        </div>
      </section>

      <PanduanBerkasAkhirPanel />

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
          icon="lock"
          title="Pengumpulan Berkas Akhir Belum Terbuka"
          description="Pengumpulan berkas akhir hanya dapat dilakukan setelah pengajuan Pendataan Magang Anda pada semester aktif berstatus Terverifikasi."
          action={
            <Link
              href="/mahasiswa/pendataan"
              className="inline-flex items-center justify-center rounded-full bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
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
                isSyncingLogbook={syncLogbookMutation.isPending}
                onSelectFile={(slotKey, file) => {
                  void handleSelectSlotFile(slotKey, file);
                }}
                onSyncLogbook={
                  slot.key === "logbook"
                    ? () => {
                        void handleSyncLogbook();
                      }
                    : undefined
                }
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
                  Dikirim pada {formatSubmittedAt(submittedAt)}. Dosen
                  pembimbing sedang memeriksa kelengkapan dan nilai konversi
                  Anda.
                </p>
              ) : missingRequirements.length > 0 ? (
                <p className="mt-0.5 text-xs text-amber-700 dark:text-amber-400">
                  Masih perlu dilengkapi: {missingRequirements.join(", ")}.
                </p>
              ) : (
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Seluruh berkas wajib (01 - 06) telah lengkap dan siap dikirim
                  ke dosen pembimbing.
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
