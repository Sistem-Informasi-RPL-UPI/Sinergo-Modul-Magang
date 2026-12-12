"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  FilePreviewModal,
  type FilePreviewData,
} from "@/components/uis/file-preview-modal";
import { ModalPortal } from "@/components/uis/modal-portal";
import { StatusBadge } from "@/components/uis/status-badge";
import { useValidateLogbookMutation } from "@/features/logbooks/hooks/use-logbooks";
import { penilaianQueryKeys } from "@/features/penilaians/hooks/use-penilaians";
import type { PenilaianEvaluationDetailDto } from "@/features/penilaians/types/penilaian.type";
import { getApiErrorMessage } from "@/libs/axios";
import { buildBerkasSubjectFileName } from "@/utils/berkas-subject-name";

export type BuktiModalMode = "logbook" | "berkas" | null;

interface PenilaianBuktiModalProps {
  mode: BuktiModalMode;
  mahasiswaNama: string;
  buktiPendukung: PenilaianEvaluationDetailDto["buktiPendukung"];
  canValidateLogbook?: boolean;
  onClose: () => void;
}

const LOGBOOK_STATUS_MAP = {
  TERVALIDASI: { label: "Tervalidasi", tone: "success" as const },
  MENUNGGU_VALIDASI: { label: "Menunggu validasi", tone: "warning" as const },
  PERLU_REVISI: { label: "Perlu revisi", tone: "danger" as const },
};

export function PenilaianBuktiModal({
  mode,
  mahasiswaNama,
  buktiPendukung,
  canValidateLogbook = true,
  onClose,
}: PenilaianBuktiModalProps) {
  const queryClient = useQueryClient();
  const validateMutation = useValidateLogbookMutation();

  const [activeRevisionId, setActiveRevisionId] = useState<string | null>(null);
  const [catatanRevisi, setCatatanRevisi] = useState("");
  const [previewFile, setPreviewFile] = useState<FilePreviewData | null>(null);
  const [processingEntry, setProcessingEntry] = useState<{
    id: string;
    action: "approve" | "revise";
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleClose = () => {
    setActiveRevisionId(null);
    setCatatanRevisi("");
    setFeedback(null);
    onClose();
  };

  useEffect(() => {
    if (!mode) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveRevisionId(null);
        setCatatanRevisi("");
        setFeedback(null);
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mode, onClose]);

  if (!mode) {
    return null;
  }

  const { logbookSummary, berkasAkhir } = buktiPendukung;

  const handleApproveLogbook = async (logbookId: string) => {
    if (processingEntry) {
      return;
    }
    setFeedback(null);
    setProcessingEntry({ id: logbookId, action: "approve" });
    try {
      const updated = await validateMutation.mutateAsync({
        id: logbookId,
        payload: { statusValidasi: "TERVALIDASI" },
      });
      await queryClient.invalidateQueries({ queryKey: penilaianQueryKeys.all });
      setActiveRevisionId(null);
      setCatatanRevisi("");
      const periodeLabel =
        updated.jenisCatatan === "REKAP_BULANAN"
          ? `bulan ke-${updated.mingguKe}`
          : `minggu ke-${updated.mingguKe}`;
      setFeedback({
        type: "success",
        message: `Logbook ${periodeLabel} berhasil divalidasi.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Gagal memvalidasi catatan logbook."),
      });
    } finally {
      setProcessingEntry(null);
    }
  };

  const handleSubmitRevision = async (logbookId: string) => {
    if (processingEntry) {
      return;
    }
    setFeedback(null);
    const trimmed = catatanRevisi.trim();
    if (trimmed.length < 5) {
      setFeedback({
        type: "error",
        message: "Catatan revisi minimal 5 karakter.",
      });
      return;
    }
    setProcessingEntry({ id: logbookId, action: "revise" });
    try {
      const updated = await validateMutation.mutateAsync({
        id: logbookId,
        payload: {
          statusValidasi: "PERLU_REVISI",
          catatanPembimbing: trimmed,
        },
      });
      await queryClient.invalidateQueries({ queryKey: penilaianQueryKeys.all });
      setActiveRevisionId(null);
      setCatatanRevisi("");
      const periodeLabel =
        updated.jenisCatatan === "REKAP_BULANAN"
          ? `bulan ke-${updated.mingguKe}`
          : `minggu ke-${updated.mingguKe}`;
      setFeedback({
        type: "success",
        message: `Permintaan revisi untuk ${periodeLabel} telah dikirim.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(
          err,
          "Gagal mengirim permintaan revisi logbook.",
        ),
      });
    } finally {
      setProcessingEntry(null);
    }
  };

  const berkasRows = berkasAkhir
    ? [
        {
          label: "01 · Letter of Acceptance (LoA)",
          url: berkasAkhir.loaUrl,
          fileName: buildBerkasSubjectFileName({
            slotKey: "loa",
            namaMahasiswa: mahasiswaNama,
            namaInstansi: "",
            fileUrl: berkasAkhir.loaUrl,
          }),
          actionLabel: "Buka PDF",
        },
        {
          label: "02 · Logbook Kegiatan Weekly/Biweekly",
          url: berkasAkhir.rubrikKonversiUrl,
          fileName: buildBerkasSubjectFileName({
            slotKey: "logbook",
            namaMahasiswa: mahasiswaNama,
            namaInstansi: "",
            fileUrl: berkasAkhir.rubrikKonversiUrl,
          }),
          actionLabel: "Buka PDF",
        },
        {
          label: "03 · Laporan Kegiatan MBKM",
          url: berkasAkhir.laporanAkhirUrl,
          fileName: buildBerkasSubjectFileName({
            slotKey: "laporanMbkm",
            namaMahasiswa: mahasiswaNama,
            namaInstansi: "",
            fileUrl: berkasAkhir.laporanAkhirUrl,
          }),
          actionLabel: "Buka PDF",
        },
        {
          label: "04 · Draft PKS",
          url: berkasAkhir.drafPksUrl,
          fileName: buildBerkasSubjectFileName({
            slotKey: "drafPks",
            namaMahasiswa: mahasiswaNama,
            namaInstansi: "Mitra",
            fileUrl: berkasAkhir.drafPksUrl,
          }),
          actionLabel: "Buka Dokumen",
        },
        {
          label: "05 · Transkrip Nilai dari Instansi",
          url: berkasAkhir.transkripInstansiUrl,
          fileName: buildBerkasSubjectFileName({
            slotKey: "transkripInstansi",
            namaMahasiswa: mahasiswaNama,
            namaInstansi: "",
            fileUrl: berkasAkhir.transkripInstansiUrl,
          }),
          actionLabel: "Buka PDF",
        },
        {
          label: "06 · Rekaman Presentasi Aplikasi / Kegiatan",
          url: berkasAkhir.presentasiUrl,
          fileName: buildBerkasSubjectFileName({
            slotKey: "presentasi",
            namaMahasiswa: mahasiswaNama,
            namaInstansi: "",
            fileUrl: berkasAkhir.presentasiUrl,
          }),
          actionLabel: "Buka Tautan",
          isExternalLink: true,
        },
        {
          label: "07 · Sertifikat Kegiatan / Kompetensi",
          url: berkasAkhir.sertifikatUrl,
          fileName: buildBerkasSubjectFileName({
            slotKey: "sertifikat",
            namaMahasiswa: mahasiswaNama,
            namaInstansi: "",
            fileUrl: berkasAkhir.sertifikatUrl,
          }),
          actionLabel: "Buka PDF",
        },
      ]
    : [];

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-4 dark:bg-slate-950/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bukti-modal-title"
      onClick={handleClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[26px] rounded-b-none border border-brand-border bg-white shadow-modal sm:max-h-[85dvh] sm:rounded-[24px] dark:border-slate-800 dark:bg-slate-900"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6 sm:py-5 dark:border-slate-800">
          <div>
            <h2
              id="bukti-modal-title"
              className="font-heading text-lg font-bold text-brand-ink dark:text-slate-100"
            >
              {mode === "logbook"
                ? `Logbook Kegiatan · ${mahasiswaNama}`
                : `Laporan & Berkas Akhir · ${mahasiswaNama}`}
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted dark:text-slate-400">
              {mode === "logbook"
                ? `${logbookSummary.totalEntri} entri (${logbookSummary.tervalidasi} tervalidasi, ${logbookSummary.menungguValidasi} menunggu, ${logbookSummary.perluRevisi} revisi)`
                : berkasAkhir
                  ? `Progres unggahan ${berkasAkhir.progresPersen}% (${berkasAkhir.jumlahTerunggah} dokumen terunggah)`
                  : "Mahasiswa belum mengunggah berkas akhir."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup dialog"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            ✕
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
          {feedback ? (
            <div
              role="status"
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                feedback.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
              }`}
            >
              {feedback.message}
            </div>
          ) : null}

          {mode === "logbook" ? (
            logbookSummary.items.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                Belum ada entri logbook yang dicatat mahasiswa.
              </p>
            ) : (
              logbookSummary.items.map((entry) => {
                const statusInfo = LOGBOOK_STATUS_MAP[entry.statusValidasi];
                const isAnyProcessing = processingEntry !== null;
                const isApprovingThis =
                  processingEntry?.id === entry.id &&
                  processingEntry.action === "approve";
                const isRevisingThis =
                  processingEntry?.id === entry.id &&
                  processingEntry.action === "revise";
                return (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/60"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#09198F] dark:text-blue-400">
                        {entry.jenisCatatan === "REKAP_BULANAN"
                          ? `Bulan ke-${entry.mingguKe}`
                          : `Minggu ke-${entry.mingguKe}`}{" "}
                        · {entry.tanggal}
                      </span>
                      <StatusBadge tone={statusInfo.tone}>
                        {statusInfo.label}
                      </StatusBadge>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                      {entry.deskripsiKegiatan}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3 dark:border-slate-700">
                      {entry.fotoBuktiUrl ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewFile({
                              url: entry.fotoBuktiUrl!,
                              title: `Bukti Logbook · ${mahasiswaNama}`,
                              fileName: entry.namaFileBukti || "lampiran",
                            })
                          }
                          className="inline-flex min-h-[40px] max-w-full items-center text-left text-xs font-semibold text-[#09198F] hover:underline dark:text-blue-400"
                        >
                          <span className="truncate">
                            Lihat bukti ({entry.namaFileBukti || "lampiran"})
                          </span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">
                          Tanpa lampiran bukti
                        </span>
                      )}

                      {canValidateLogbook ? (
                        <div className="flex flex-wrap items-center gap-2">
                          {entry.statusValidasi !== "TERVALIDASI" ? (
                            <button
                              type="button"
                              disabled={isAnyProcessing}
                              onClick={() => {
                                void handleApproveLogbook(entry.id);
                              }}
                              className="inline-flex min-h-[40px] items-center rounded-full bg-emerald-600 px-3.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {isApprovingThis ? "Memproses..." : "Validasi"}
                            </button>
                          ) : null}

                          <button
                            type="button"
                            disabled={isAnyProcessing}
                            onClick={() => {
                              setFeedback(null);
                              if (activeRevisionId === entry.id) {
                                setActiveRevisionId(null);
                                setCatatanRevisi("");
                              } else {
                                setActiveRevisionId(entry.id);
                                setCatatanRevisi("");
                              }
                            }}
                            className="inline-flex min-h-[40px] items-center rounded-full border border-rose-200 bg-white px-3.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-rose-800 dark:bg-slate-800 dark:text-rose-300 dark:hover:bg-rose-950/50"
                          >
                            {activeRevisionId === entry.id
                              ? "Batal revisi"
                              : "Minta revisi"}
                          </button>
                        </div>
                      ) : null}
                    </div>

                    {activeRevisionId === entry.id ? (
                      <div className="mt-3 space-y-2 rounded-xl border border-rose-100 bg-white p-3 dark:border-rose-900/50 dark:bg-slate-900">
                        <label
                          htmlFor={`revisi-note-${entry.id}`}
                          className="block text-xs font-semibold text-brand-ink dark:text-slate-100"
                        >
                          Catatan perbaikan untuk mahasiswa
                        </label>
                        <textarea
                          id={`revisi-note-${entry.id}`}
                          rows={2}
                          value={catatanRevisi}
                          onChange={(e) => setCatatanRevisi(e.target.value)}
                          placeholder="Jelaskan bagian logbook atau bukti yang perlu diperbaiki..."
                          className="w-full resize-none rounded-xl border border-slate-200 px-3 py-2 text-xs text-brand-ink outline-none focus:border-[#09198F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            disabled={isAnyProcessing}
                            onClick={() => {
                              void handleSubmitRevision(entry.id);
                            }}
                            className="inline-flex min-h-[40px] items-center rounded-full bg-rose-600 px-4 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isRevisingThis
                              ? "Mengirim..."
                              : "Kirim permintaan revisi"}
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })
            )
          ) : berkasRows.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              Mahasiswa belum mengunggah dokumen berkas akhir.
            </p>
          ) : (
            berkasRows.map((row) => (
              <div
                key={row.label}
                className="flex flex-col gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 dark:border-slate-800 dark:bg-slate-800/60"
              >
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {row.label}
                </span>
                {row.url ? (
                  "isExternalLink" in row && row.isExternalLink ? (
                    <a
                      href={row.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] w-full shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-[#09198F] px-4 text-xs font-semibold text-[#09198F] transition hover:bg-[#EEF2FF] sm:w-auto dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800"
                    >
                      {row.actionLabel}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewFile({
                          url: row.url!,
                          title: `${row.label} · ${mahasiswaNama}`,
                          fileName: row.fileName ?? `${row.label}.pdf`,
                        })
                      }
                      className="inline-flex min-h-[40px] w-full shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-[#09198F] px-4 text-xs font-semibold text-[#09198F] transition hover:bg-[#EEF2FF] sm:w-auto dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800"
                    >
                      {row.actionLabel}
                    </button>
                  )
                ) : (
                  <span className="text-xs font-medium text-slate-400">
                    Belum diunggah
                  </span>
                )}
              </div>
            ))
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
