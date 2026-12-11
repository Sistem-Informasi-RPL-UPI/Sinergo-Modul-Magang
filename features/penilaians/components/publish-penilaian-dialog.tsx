"use client";

import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { CloseCrossIcon } from "@/components/layouts/nav-icons";
import { ModalPortal } from "@/components/uis/modal-portal";
import type { PenilaianEvaluationDetailDto } from "@/features/penilaians/types/penilaian.type";
import { cn } from "@/utils/cn";

export interface PublishPenilaianDialogProps {
  isOpen: boolean;
  mahasiswaNama: string;
  mataKuliahLabel: string;
  finalScore: number | null;
  letterGrade: string | null;
  bobotMutu: number | null;
  buktiPendukung: PenilaianEvaluationDetailDto["buktiPendukung"];
  isLoading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function PublishPenilaianDialog(props: PublishPenilaianDialogProps) {
  if (!props.isOpen) {
    return null;
  }

  return <PublishPenilaianDialogContent {...props} />;
}

function PublishPenilaianDialogContent({
  mahasiswaNama,
  mataKuliahLabel,
  finalScore,
  letterGrade,
  bobotMutu,
  buktiPendukung,
  isLoading = false,
  onConfirm,
  onClose,
}: PublishPenilaianDialogProps) {
  const [acknowledged, setAcknowledged] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isLoading) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLoading, onClose]);

  const { logbookSummary, berkasAkhir } = buktiPendukung;
  const wajibCount = berkasAkhir?.wajibTerunggahCount ?? 0;
  const logbookOk =
    logbookSummary.totalEntri > 0 &&
    logbookSummary.menungguValidasi === 0 &&
    logbookSummary.perluRevisi === 0;
  const berkasOk = wajibCount >= 6;
  const hasWarnings = !logbookOk || !berkasOk;

  const logbookStatusText =
    logbookSummary.totalEntri === 0
      ? "Belum ada entri logbook"
      : logbookOk
        ? `Semua ${logbookSummary.totalEntri} entri tervalidasi`
        : `${logbookSummary.tervalidasi}/${logbookSummary.totalEntri} tervalidasi · ${logbookSummary.menungguValidasi} menunggu${
            logbookSummary.perluRevisi > 0
              ? `, ${logbookSummary.perluRevisi} revisi`
              : ""
          }`;

  const berkasStatusText = berkasOk
    ? "6 dari 6 dokumen wajib terunggah"
    : `${wajibCount} dari 6 dokumen wajib terunggah`;

  const canSubmit = !isLoading && (!hasWarnings || acknowledged);

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[2px]"
        onClick={(event) => {
          if (event.target === event.currentTarget && !isLoading) {
            onClose();
          }
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="publish-dialog-title"
          className="w-full max-w-[460px] rounded-[24px] border border-slate-100 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3
                id="publish-dialog-title"
                className="font-heading text-[18px] font-bold leading-snug text-brand-ink dark:text-slate-100"
              >
                Publikasikan nilai konversi?
              </h3>
              <p className="mt-0.5 truncate text-xs text-brand-muted dark:text-slate-400">
                {mahasiswaNama} · {mataKuliahLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              aria-label="Tutup dialog publikasi"
              className="inline-flex h-10 w-10 -mr-2 -mt-2 shrink-0 items-center justify-center rounded-full text-brand-muted transition-colors hover:bg-brand-soft hover:text-brand-ink disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <CloseCrossIcon className="h-5 w-5" />
            </button>
          </div>

          {/* Ringkasan Nilai Akhir */}
          <div className="mt-4 flex items-center justify-between rounded-2xl border border-[#E1E5F2] bg-[#F8FAFF] px-4 py-3 dark:border-slate-800 dark:bg-slate-800/60">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#71809B] dark:text-slate-400">
                Nilai Akhir Konversi
              </p>
              <p className="mt-0.5 text-lg font-bold text-[#14213D] tabular-nums dark:text-white">
                {finalScore !== null ? finalScore.toFixed(2) : "-"}{" "}
                <span className="text-xs font-medium text-[#71809B] dark:text-slate-400">
                  {bobotMutu !== null ? `· Mutu ${bobotMutu.toFixed(1)}` : ""}
                </span>
              </p>
            </div>
            <span className="inline-flex h-10 min-w-[40px] items-center justify-center rounded-xl bg-[#09198F] px-3 text-sm font-bold text-white">
              {letterGrade ?? "-"}
            </span>
          </div>

          {/* Crosscheck Kelengkapan */}
          <div className="mt-4 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Crosscheck Kelengkapan
            </p>
            <div className="space-y-2 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex items-start gap-2.5">
                {logbookOk ? (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-500 dark:text-amber-400"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0 text-xs">
                  <p className="font-semibold text-brand-ink dark:text-slate-100">
                    Logbook Kegiatan
                  </p>
                  <p
                    className={cn(
                      "mt-0.5",
                      logbookOk
                        ? "text-emerald-700 dark:text-emerald-300"
                        : "text-amber-700 dark:text-amber-300",
                    )}
                  >
                    {logbookStatusText}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 border-t border-slate-200/70 pt-2 dark:border-slate-700/70">
                {berkasOk ? (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-500 dark:text-amber-400"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0 text-xs">
                  <p className="font-semibold text-brand-ink dark:text-slate-100">
                    Berkas Akhir Wajib
                  </p>
                  <p
                    className={cn(
                      "mt-0.5",
                      berkasOk
                        ? "text-emerald-700 dark:text-emerald-300"
                        : "text-amber-700 dark:text-amber-300",
                    )}
                  >
                    {berkasStatusText}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {hasWarnings ? (
            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 dark:border-amber-800/70 dark:bg-amber-950/40">
              <p className="text-xs leading-relaxed text-amber-900 dark:text-amber-200">
                Masih ada kelengkapan yang belum terpenuhi. Setelah
                dipublikasikan, nilai akan dikunci dan langsung terlihat oleh
                mahasiswa.
              </p>
              <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-xs font-medium text-amber-950 dark:text-amber-100">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(event) => setAcknowledged(event.target.checked)}
                  disabled={isLoading}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-amber-400 text-[#0300B7] focus:ring-[#0300B7]"
                />
                <span>
                  Saya sudah memeriksa kelengkapan di atas dan tetap ingin
                  mempublikasikan nilai ini.
                </span>
              </label>
            </div>
          ) : (
            <p className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200">
              Seluruh kelengkapan logbook dan berkas wajib telah terpenuhi.
              Setelah dipublikasikan, nilai akhir akan dikunci dan langsung
              terlihat oleh mahasiswa.
            </p>
          )}

          <div className="mt-5 flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-end dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-brand-border bg-white px-5 py-2.5 text-[13.5px] font-bold text-brand-ink transition-colors hover:bg-brand-soft disabled:opacity-50 sm:w-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Periksa ulang
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={!canSubmit}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-gradient-to-r from-brand-deep to-brand-royal px-5 py-2.5 text-[13.5px] font-bold text-white shadow-nav-active transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {isLoading ? "Mempublikasikan..." : "Ya, publikasikan"}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
