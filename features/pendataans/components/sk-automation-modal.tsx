"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ConfirmDialog } from "@/components/uis/confirm-dialog";
import {
  FilePreviewModal,
  type FilePreviewData,
} from "@/components/uis/file-preview-modal";
import { ModalPortal } from "@/components/uis/modal-portal";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/uis/page-state";
import { StatusBadge } from "@/components/uis/status-badge";
import { useRekapPendataansQuery } from "@/features/pendataans/hooks/use-pendataans";
import {
  useDokumenSksQuery,
  useSahkanDokumenSkMutation,
  useSaveDokumenSkMutation,
} from "@/features/pendataans/hooks/use-sks";
import type { DokumenSkDetailDto } from "@/features/pendataans/types/sk.type";
import { useUploadFileMutation } from "@/features/uploads/hooks/use-upload-file";
import { getApiErrorMessage } from "@/libs/axios";
import { cn } from "@/utils/cn";

const MAX_SK_PDF_BYTES = 4 * 1024 * 1024;

interface SkAutomationModalProps {
  isOpen: boolean;
  semesterId?: string;
  semesterLabel?: string;
  initialPendataanId?: string | null;
  canApproveSk?: boolean;
  onClose: () => void;
}

type SkStatusFilter = "ALL" | "DRAF_MENUNGGU" | "DISAHKAN";

const JENIS_SK_LABEL: Record<DokumenSkDetailDto["jenisSk"], string> = {
  SK_PENUGASAN: "SK Penugasan Magang",
  SK_PEMBIMBING: "SK Dosen Pembimbing UPI",
  SK_KUNJUNG_LAPANGAN: "SK Dosen Kunjung Lapangan",
};

export function SkAutomationModal({
  isOpen,
  semesterId,
  semesterLabel,
  initialPendataanId = null,
  canApproveSk = true,
  onClose,
}: SkAutomationModalProps) {
  const [statusFilter, setStatusFilter] = useState<SkStatusFilter>("ALL");
  const [selectedPendataanId, setSelectedPendataanId] = useState<string>(
    initialPendataanId ?? "",
  );
  const [jenisSk, setJenisSk] =
    useState<DokumenSkDetailDto["jenisSk"]>("SK_PENUGASAN");
  const [nomorSk, setNomorSk] = useState("");
  const [fileSkUrl, setFileSkUrl] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [confirmApproveTarget, setConfirmApproveTarget] =
    useState<DokumenSkDetailDto | null>(null);
  const [previewFile, setPreviewFile] = useState<FilePreviewData | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { data, isLoading, isError, error, refetch } = useDokumenSksQuery(
    {
      semesterId,
      statusPengesahan: statusFilter === "ALL" ? undefined : statusFilter,
      limit: 25,
    },
    isOpen,
  );

  const { data: verifiedPendataans } = useRekapPendataansQuery(
    {
      semesterId,
      status: "TERVERIFIKASI",
      limit: 50,
    },
    isOpen,
  );

  const uploadMutation = useUploadFileMutation();
  const saveSkMutation = useSaveDokumenSkMutation();
  const sahkanMutation = useSahkanDokumenSkMutation();

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const items = data?.items ?? [];
  const verifiedOptions = verifiedPendataans?.items ?? [];
  const effectivePendataanId = selectedPendataanId || initialPendataanId || "";

  const handleSelectPdf = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    setFeedback(null);
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setFeedback({
        tone: "error",
        text: "Berkas SK wajib berformat PDF (.pdf).",
      });
      return;
    }
    if (file.size > MAX_SK_PDF_BYTES) {
      setFeedback({
        tone: "error",
        text: "Ukuran berkas PDF SK maksimal 4 MB.",
      });
      return;
    }

    try {
      const uploaded = await uploadMutation.mutateAsync({
        file,
        category: "dokumen-sk",
      });
      setFileSkUrl(uploaded.fileUrl);
      setUploadedFileName(uploaded.originalName);
      setFeedback({
        tone: "success",
        text: `Berkas ${uploaded.originalName} siap disimpan.`,
      });
    } catch (err) {
      setFeedback({
        tone: "error",
        text: getApiErrorMessage(err, "Gagal mengunggah berkas PDF SK."),
      });
    }
  };

  const handleSaveSk = async () => {
    setFeedback(null);

    if (!effectivePendataanId) {
      setFeedback({
        tone: "error",
        text: "Pilih mahasiswa terverifikasi terlebih dahulu.",
      });
      return;
    }
    if (nomorSk.trim().length < 3) {
      setFeedback({
        tone: "error",
        text: "Nomor SK wajib diisi minimal 3 karakter.",
      });
      return;
    }
    if (!fileSkUrl) {
      setFeedback({
        tone: "error",
        text: "Unggah berkas PDF SK dari kampus terlebih dahulu.",
      });
      return;
    }

    try {
      const saved = await saveSkMutation.mutateAsync({
        pendataanId: effectivePendataanId,
        jenisSk,
        nomorSk: nomorSk.trim(),
        fileSkUrl,
      });
      setNomorSk("");
      setFileSkUrl("");
      setUploadedFileName("");
      setFeedback({
        tone: "success",
        text: `Dokumen ${saved.nomorSk} berhasil dicatat dan menunggu pengesahan Kaprodi.`,
      });
    } catch (err) {
      setFeedback({
        tone: "error",
        text: getApiErrorMessage(err, "Gagal menyimpan dokumen SK."),
      });
    }
  };

  const handleConfirmApprove = async () => {
    if (!confirmApproveTarget) {
      return;
    }
    setFeedback(null);
    try {
      await sahkanMutation.mutateAsync(confirmApproveTarget.id);
      setFeedback({
        tone: "success",
        text: `Dokumen ${confirmApproveTarget.nomorSk} berhasil disahkan secara resmi.`,
      });
      setConfirmApproveTarget(null);
    } catch (err) {
      setFeedback({
        tone: "error",
        text: getApiErrorMessage(err, "Gagal mengesahkan dokumen SK."),
      });
      setConfirmApproveTarget(null);
    }
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-4 dark:bg-slate-950/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sk-automation-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[26px] rounded-b-none bg-white shadow-modal sm:max-h-[90dvh] sm:rounded-[24px] dark:border dark:border-slate-800 dark:bg-slate-900"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 bg-gradient-to-r from-[#09198F] to-[#1D30C0] px-5 py-4 text-white sm:px-6 sm:py-5">
          <div>
            <h2
              id="sk-automation-modal-title"
              className="font-heading text-xl font-bold"
            >
              Pencatatan &amp; Pengesahan Dokumen SK
            </h2>
            <p className="mt-0.5 text-xs text-white/80">
              {semesterLabel
                ? `Periode ${semesterLabel} · Catat Nomor SK, Jenis SK, dan unggah PDF SK dari lembaga kampus.`
                : "Catat Nomor SK, Jenis SK, dan unggah PDF SK dari lembaga kampus untuk pengesahan Kaprodi."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal dokumen SK"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            ✕
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/50">
            <div>
              <h3 className="font-heading text-sm font-bold text-brand-ink dark:text-slate-100">
                Input Dokumen SK dari Kampus
              </h3>
              <p className="mt-0.5 text-xs text-brand-muted dark:text-slate-400">
                Unggah file PDF SK resmi/draf yang diterbitkan lembaga kampus,
                lalu simpan untuk diverifikasi dan disahkan Kaprodi.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="sk-pendataan-select"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Mahasiswa terverifikasi
                </label>
                <select
                  id="sk-pendataan-select"
                  value={effectivePendataanId}
                  onChange={(event) =>
                    setSelectedPendataanId(event.target.value)
                  }
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-900 outline-none transition focus:border-[#09198F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-blue-500"
                >
                  <option value="">Pilih mahasiswa...</option>
                  {verifiedOptions.map((mhs) => (
                    <option key={mhs.id} value={mhs.id}>
                      {mhs.mahasiswa.nama} ({mhs.mahasiswa.nim}) -{" "}
                      {mhs.namaInstansi}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="sk-jenis-select"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Jenis SK
                </label>
                <select
                  id="sk-jenis-select"
                  value={jenisSk}
                  onChange={(event) =>
                    setJenisSk(
                      event.target.value as DokumenSkDetailDto["jenisSk"],
                    )
                  }
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-900 outline-none transition focus:border-[#09198F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-blue-500"
                >
                  <option value="SK_PENUGASAN">SK Penugasan Magang</option>
                  <option value="SK_PEMBIMBING">
                    SK Dosen Pembimbing UPI
                  </option>
                  <option value="SK_KUNJUNG_LAPANGAN">
                    SK Dosen Kunjung Lapangan
                  </option>
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="sk-nomor-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Nomor SK
                </label>
                <input
                  id="sk-nomor-input"
                  type="text"
                  value={nomorSk}
                  onChange={(event) => setNomorSk(event.target.value)}
                  placeholder="Contoh: 124/UN40.C10/PK.01/2027"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-900 outline-none transition focus:border-[#09198F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Unggah File PDF SK (maks. 4 MB)
                </span>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf"
                    onChange={(event) => {
                      void handleSelectPdf(event);
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadMutation.isPending}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border border-[#09198F] bg-white px-4 text-xs font-semibold text-[#09198F] transition hover:bg-[#EEF2FF] disabled:opacity-60 dark:border-blue-500 dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-blue-950/60"
                  >
                    {uploadMutation.isPending
                      ? "Mengunggah..."
                      : fileSkUrl
                        ? "Ganti PDF"
                        : "Pilih File PDF"}
                  </button>
                  <span className="min-w-0 truncate text-xs text-slate-600 dark:text-slate-400">
                    {uploadedFileName || "Belum ada file dipilih"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200/70 pt-3 dark:border-slate-700/70">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`/api/sks/usulan-docx?jenisSk=${encodeURIComponent(jenisSk)}${effectivePendataanId ? `&pendataanId=${encodeURIComponent(effectivePendataanId)}` : ""}${nomorSk.trim() ? `&nomorUsulan=${encodeURIComponent(nomorSk.trim())}` : ""}`}
                  className={cn(
                    "inline-flex min-h-[42px] items-center justify-center rounded-full border border-[#09198F] bg-white px-4 text-xs font-semibold text-[#09198F] transition hover:bg-[#EEF2FF] dark:border-blue-500 dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-blue-950/60",
                    !effectivePendataanId && "pointer-events-none opacity-50",
                  )}
                  aria-disabled={!effectivePendataanId}
                >
                  Generate Usulan SK (.docx)
                </a>
                <a
                  href={`/api/sks/usulan-docx?jenisSk=${encodeURIComponent(jenisSk)}${nomorSk.trim() ? `&nomorUsulan=${encodeURIComponent(nomorSk.trim())}` : ""}`}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:border-[#09198F] hover:text-[#09198F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-400"
                >
                  Generate Rekap Usulan (.docx)
                </a>
              </div>

              <button
                type="button"
                disabled={saveSkMutation.isPending || uploadMutation.isPending}
                onClick={() => {
                  void handleSaveSk();
                }}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#09198F] px-6 text-xs font-semibold text-white transition hover:bg-[#071474] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saveSkMutation.isPending
                  ? "Menyimpan..."
                  : "Simpan Dokumen SK"}
              </button>
            </div>
          </section>

          {feedback ? (
            <div
              role="status"
              className={cn(
                "rounded-2xl border px-4 py-3 text-xs font-medium",
                feedback.tone === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300",
              )}
            >
              {feedback.text}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { value: "ALL", label: "Semua SK" },
                { value: "DRAF_MENUNGGU", label: "Menunggu Pengesahan" },
                { value: "DISAHKAN", label: "Sudah Disahkan" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={cn(
                  "min-h-[38px] whitespace-nowrap rounded-full px-4 text-xs font-semibold transition",
                  statusFilter === opt.value
                    ? "bg-[#09198F] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {isLoading ? (
            <LoadingStateCard title="Memuat daftar dokumen SK" rows={4} />
          ) : isError ? (
            <ErrorStateCard
              title="Gagal memuat daftar SK"
              message={getApiErrorMessage(
                error,
                "Terjadi kendala saat mengambil dokumen SK.",
              )}
              onRetry={() => void refetch()}
            />
          ) : items.length === 0 ? (
            <EmptyStateCard
              title="Belum ada dokumen SK tercatat"
              description="Gunakan form di atas untuk mencatat Nomor SK, Jenis SK, dan mengunggah file PDF SK dari lembaga kampus."
            />
          ) : (
            <div className="space-y-3">
              {items.map((sk) => {
                const isApproved = sk.statusPengesahan === "DISAHKAN";
                return (
                  <div
                    key={sk.id}
                    className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-800/60"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#09198F] dark:text-blue-400">
                          {sk.nomorSk}
                        </span>
                        <StatusBadge tone={isApproved ? "success" : "warning"}>
                          {isApproved ? "Disahkan" : "Menunggu Pengesahan"}
                        </StatusBadge>
                        <StatusBadge tone="neutral">
                          {JENIS_SK_LABEL[sk.jenisSk]}
                        </StatusBadge>
                      </div>
                      <p className="text-sm font-bold text-brand-ink dark:text-slate-100">
                        {sk.pendataan.mahasiswa.nama} (
                        {sk.pendataan.mahasiswa.nim})
                      </p>
                      <p className="text-xs text-brand-muted dark:text-slate-400">
                        {sk.pendataan.namaInstansi} · {sk.pendataan.posisi}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewFile({
                            url: `/api/sks/${sk.id}/unduh`,
                            title: JENIS_SK_LABEL[sk.jenisSk],
                            fileName: `${sk.nomorSk}.pdf`,
                            downloadUrl: `/api/sks/${sk.id}/unduh?download=1`,
                          })
                        }
                        className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-brand-ink transition hover:border-[#09198F] hover:text-[#09198F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-400"
                      >
                        Lihat PDF
                      </button>

                      {canApproveSk && !isApproved ? (
                        <button
                          type="button"
                          disabled={sahkanMutation.isPending}
                          onClick={() => setConfirmApproveTarget(sk)}
                          className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#09198F] px-4 text-xs font-semibold text-white transition hover:bg-[#071474] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Sahkan SK
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(confirmApproveTarget)}
        title="Sahkan dokumen SK?"
        description={
          confirmApproveTarget
            ? `Dokumen ${confirmApproveTarget.nomorSk} untuk ${confirmApproveTarget.pendataan.mahasiswa.nama} akan disahkan secara resmi oleh Kaprodi.`
            : ""
        }
        confirmLabel="Ya, sahkan SK"
        cancelLabel="Batal"
        tone="primary"
        isLoading={sahkanMutation.isPending}
        onConfirm={() => {
          void handleConfirmApprove();
        }}
        onClose={() => setConfirmApproveTarget(null)}
      />

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
    </ModalPortal>
  );
}
