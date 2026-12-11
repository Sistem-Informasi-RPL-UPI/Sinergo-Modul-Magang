"use client";

import { useEffect, useState } from "react";
import {
  FilePreviewModal,
  type FilePreviewData,
} from "@/components/uis/file-preview-modal";
import { ModalPortal } from "@/components/uis/modal-portal";
import { ErrorStateCard, LoadingStateCard } from "@/components/uis/page-state";
import { StatusBadge } from "@/components/uis/status-badge";
import {
  useDecideVerifikasiMutation,
  useRekapPendataanDetailQuery,
} from "@/features/pendataans/hooks/use-pendataans";
import { getApiErrorMessage } from "@/libs/axios";
import { cn } from "@/utils/cn";

interface VerifikasiPendataanDetailModalProps {
  pendataanId: string | null;
  onClose: () => void;
  onSuccessMessage: (message: string) => void;
  onOpenSkForStudent?: (pendataanId: string) => void;
}

const STATUS_BADGE_MAP = {
  DRAF: { label: "Draf", tone: "neutral" as const },
  MENUNGGU: { label: "Menunggu", tone: "warning" as const },
  PERLU_REVISI: { label: "Perlu revisi", tone: "danger" as const },
  TERVERIFIKASI: { label: "Terverifikasi", tone: "success" as const },
};

export function VerifikasiPendataanDetailModal({
  pendataanId,
  onClose,
  onSuccessMessage,
  onOpenSkForStudent,
}: VerifikasiPendataanDetailModalProps) {
  const { data, isLoading, isError, error, refetch } =
    useRekapPendataanDetailQuery(pendataanId);
  const decideMutation = useDecideVerifikasiMutation();

  const [catatanRevisi, setCatatanRevisi] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<FilePreviewData | null>(null);

  useEffect(() => {
    if (!pendataanId) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pendataanId, onClose]);

  if (!pendataanId) {
    return null;
  }

  const handleVerifyApprove = async () => {
    setActionError(null);
    try {
      await decideMutation.mutateAsync({
        id: pendataanId,
        payload: {
          statusPendataan: "TERVERIFIKASI",
        },
      });
      onSuccessMessage("Pendataan magang mahasiswa berhasil diverifikasi.");
      onClose();
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, "Gagal memverifikasi pendataan mahasiswa."),
      );
    }
  };

  const handleRequestRevision = async () => {
    setActionError(null);
    const trimmed = catatanRevisi.trim();
    if (trimmed.length < 5) {
      setActionError("Tuliskan catatan revisi minimal 5 karakter.");
      return;
    }
    try {
      await decideMutation.mutateAsync({
        id: pendataanId,
        payload: {
          statusPendataan: "PERLU_REVISI",
          catatanRevisi: trimmed,
        },
      });
      onSuccessMessage("Permintaan revisi pendataan berhasil dikirim.");
      setCatatanRevisi("");
      onClose();
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, "Gagal mengirim permintaan revisi."),
      );
    }
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-4 dark:bg-slate-950/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verifikasi-detail-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[26px] rounded-b-none bg-white shadow-modal sm:max-h-[90dvh] sm:rounded-[24px] dark:border dark:border-slate-800 dark:bg-slate-900"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 bg-gradient-to-r from-[#09198F] to-[#1D30C0] px-5 py-4 text-white sm:px-6 sm:py-5">
          <div>
            <h2
              id="verifikasi-detail-modal-title"
              className="font-heading text-xl font-bold"
            >
              Detail Pendataan &amp; Verifikasi
            </h2>
            <p className="mt-0.5 text-xs text-white/80">
              Tinjau data pengajuan magang, pembimbing lapangan, mata kuliah
              konversi, LOA, dan status SK mahasiswa.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal detail pendataan"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            ✕
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
          {isLoading ? (
            <LoadingStateCard title="Memuat detail pendataan" rows={4} />
          ) : isError || !data ? (
            <ErrorStateCard
              title="Gagal memuat detail pendataan"
              message={getApiErrorMessage(
                error,
                "Data detail pendataan mahasiswa tidak tersedia.",
              )}
              onRetry={() => void refetch()}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/60">
                <div>
                  <p className="text-base font-bold text-brand-ink dark:text-slate-100">
                    {data.mahasiswa.nama}
                  </p>
                  <p className="text-xs text-brand-muted dark:text-slate-400">
                    NIM {data.mahasiswa.nim} · Angkatan{" "}
                    {data.mahasiswa.angkatan} · {data.mahasiswa.prodi}
                  </p>
                </div>
                <StatusBadge tone={STATUS_BADGE_MAP[data.statusPendataan].tone}>
                  {STATUS_BADGE_MAP[data.statusPendataan].label}
                </StatusBadge>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Instansi &amp; Posisi
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-brand-ink dark:text-slate-100">
                    {data.namaInstansi} · {data.posisi}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {data.alamatInstansi}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Pembimbing &amp; LOA
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-brand-ink dark:text-slate-100">
                    UPI: {data.dosenPembimbing.namaBergelar}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                    Lapangan: {data.pembimbingLapangan || "-"}
                  </p>
                  {data.fileLoaAwalUrl ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewFile({
                          url: data.fileLoaAwalUrl,
                          title: "Letter of Acceptance (LOA)",
                          fileName: data.fileLoaAwalNama || "LOA.pdf",
                        })
                      }
                      className="mt-1 inline-flex min-h-[38px] items-center text-left text-xs font-semibold text-[#09198F] hover:underline sm:min-h-0 dark:text-blue-400"
                    >
                      Lihat LOA ({data.fileLoaAwalNama || "PDF"})
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Pembimbing Lapangan (Input Mahasiswa)
                </p>
                <p className="mt-0.5 text-xs font-bold text-brand-ink dark:text-slate-100">
                  {data.pembimbingLapangan?.trim()
                    ? data.pembimbingLapangan
                    : "Belum diisi (opsional)"}
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-400">
                  Mata Kuliah Konversi ({data.totalMkKonversi} MK ·{" "}
                  {data.totalSksKonversi} SKS)
                </h3>
                <div className="space-y-2">
                  {data.konversiMks.map((mk) => (
                    <div
                      key={mk.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div>
                        <p className="font-bold text-brand-ink dark:text-slate-100">
                          {mk.kodeMk} · {mk.namaMk}
                        </p>
                        <p className="text-brand-muted dark:text-slate-400">
                          Pengampu: {mk.dosenPengampu.namaBergelar}
                        </p>
                      </div>
                      <StatusBadge tone="info">{mk.sksKonversi} SKS</StatusBadge>
                    </div>
                  ))}
                </div>
              </div>

              {data.dokumenSks.length > 0 ? (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-400">
                    Dokumen SK Terkait
                  </h3>
                  <div className="space-y-2">
                    {data.dokumenSks.map((sk) => (
                      <div
                        key={sk.id}
                        className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-3 dark:border-slate-800 dark:bg-slate-800/60"
                      >
                        <div className="min-w-0 break-words">
                          <span className="font-bold text-[#09198F] dark:text-blue-400">
                            {sk.nomorSk}
                          </span>{" "}
                          <span className="text-slate-600 dark:text-slate-300">({sk.jenisSk})</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                          <StatusBadge
                            tone={
                              sk.statusPengesahan === "DISAHKAN"
                                ? "success"
                                : "warning"
                            }
                          >
                            {sk.statusPengesahan === "DISAHKAN"
                              ? "Disahkan"
                              : "Menunggu Pengesahan"}
                          </StatusBadge>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewFile({
                                url: `/api/sks/${sk.id}/unduh`,
                                title: `Dokumen SK (${sk.jenisSk})`,
                                fileName: `${sk.nomorSk}.pdf`,
                                downloadUrl: `/api/sks/${sk.id}/unduh?download=1`,
                              })
                            }
                            className="inline-flex min-h-[38px] items-center rounded-lg px-2.5 font-semibold text-[#09198F] hover:bg-blue-50 hover:underline sm:min-h-0 sm:px-1 dark:text-blue-400 dark:hover:bg-blue-950/50"
                          >
                            Lihat
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {actionError ? (
                <div
                  role="alert"
                  className={cn(
                    "rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300",
                  )}
                >
                  {actionError}
                </div>
              ) : null}

              {data.statusPendataan === "MENUNGGU" ? (
                <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="catatanRevisiModal"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      Catatan revisi (wajib diisi jika meminta revisi)
                    </label>
                    <textarea
                      id="catatanRevisiModal"
                      rows={2}
                      value={catatanRevisi}
                      onChange={(event) => setCatatanRevisi(event.target.value)}
                      placeholder="Tuliskan alasan revisi jika ada dokumen/data yang perlu diperbaiki..."
                      className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-base text-slate-800 outline-none focus:border-[#09198F] focus:bg-white sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-500 dark:focus:bg-slate-800"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-end">
                    <button
                      type="button"
                      disabled={decideMutation.isPending}
                      onClick={() => {
                        void handleRequestRevision();
                      }}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-rose-200 bg-rose-50 px-5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/60"
                    >
                      Minta Revisi
                    </button>
                    <button
                      type="button"
                      disabled={decideMutation.isPending}
                      onClick={() => {
                        void handleVerifyApprove();
                      }}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#09198F] px-6 text-xs font-semibold text-white transition hover:bg-[#071474] disabled:opacity-60"
                    >
                      {decideMutation.isPending
                        ? "Memproses..."
                        : "Setujui & Verifikasi"}
                    </button>
                  </div>
                </div>
              ) : data.statusPendataan === "TERVERIFIKASI" &&
                onOpenSkForStudent ? (
                <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSkForStudent(pendataanId);
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#09198F] px-5 text-xs font-semibold text-white transition hover:bg-[#071474]"
                  >
                    Catat / Unggah SK Mahasiswa Ini
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </ModalPortal>
  );
}
