"use client";

import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/uis/confirm-dialog";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/uis/page-state";
import { StatusBadge } from "@/components/uis/status-badge";
import {
  useDokumenSksQuery,
  useGenerateDrafSkMutation,
  useSahkanDokumenSkMutation,
} from "@/features/pendataans/hooks/use-sks";
import type { DokumenSkDetailDto } from "@/features/pendataans/types/sk.type";
import { getApiErrorMessage } from "@/libs/axios";
import { cn } from "@/utils/cn";

interface SkAutomationModalProps {
  isOpen: boolean;
  semesterId?: string;
  semesterLabel?: string;
  canApproveSk?: boolean;
  onClose: () => void;
}

type SkStatusFilter = "ALL" | "DRAF_MENUNGGU" | "DISAHKAN";

const JENIS_SK_LABEL: Record<DokumenSkDetailDto["jenisSk"], string> = {
  SK_PENUGASAN: "SK Penugasan",
  SK_PEMBIMBING: "SK Pembimbing",
  SK_KUNJUNG_LAPANGAN: "SK Kunjung Lapangan",
};

export function SkAutomationModal({
  isOpen,
  semesterId,
  semesterLabel,
  canApproveSk = true,
  onClose,
}: SkAutomationModalProps) {
  const [statusFilter, setStatusFilter] = useState<SkStatusFilter>("ALL");
  const [confirmApproveTarget, setConfirmApproveTarget] =
    useState<DokumenSkDetailDto | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const { data, isLoading, isError, error, refetch } = useDokumenSksQuery(
    {
      semesterId,
      statusPengesahan: statusFilter === "ALL" ? undefined : statusFilter,
      limit: 25,
    },
    isOpen,
  );

  const generateMutation = useGenerateDrafSkMutation();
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

  const handleBatchGenerate = async () => {
    setFeedback(null);
    try {
      const result = await generateMutation.mutateAsync({
        batchSemester: true,
        semesterId,
      });
      setFeedback({
        tone: "success",
        text: `Berhasil memproses ${result.processedPendataanCount} pendataan terverifikasi dan membuat ${result.generatedCount} draf SK baru.`,
      });
    } catch (err) {
      setFeedback({
        tone: "error",
        text: getApiErrorMessage(err, "Gagal membuat draf SK batch semester."),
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
        text: `Dokumen ${confirmApproveTarget.nomorSk} berhasil disahkan.`,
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sk-automation-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-[24px] bg-white shadow-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-[#09198F] to-[#1D30C0] px-6 py-5 text-white">
          <div>
            <h2
              id="sk-automation-modal-title"
              className="font-heading text-xl font-bold"
            >
              Otomatisasi Generasi &amp; Pengesahan SK
            </h2>
            <p className="mt-0.5 text-xs text-white/80">
              {semesterLabel
                ? `Periode ${semesterLabel} · Generate draf SK otomatis untuk seluruh pendataan terverifikasi.`
                : "Generate draf SK otomatis dan sahkan dokumen Surat Keputusan MBKM."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal otomatisasi SK"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={generateMutation.isPending}
              onClick={() => {
                void handleBatchGenerate();
              }}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#09198F] px-5 text-xs font-semibold text-white transition hover:bg-[#071474] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {generateMutation.isPending
                ? "Memproses Draf SK..."
                : "Generate Draf SK Semester Ini"}
            </button>
          </div>

          {feedback ? (
            <div
              role="status"
              className={cn(
                "rounded-2xl border px-4 py-3 text-xs font-medium",
                feedback.tone === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-rose-200 bg-rose-50 text-rose-800",
              )}
            >
              {feedback.text}
            </div>
          ) : null}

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
              title="Belum ada dokumen SK"
              description="Klik tombol Generate Draf SK Semester Ini untuk membuat draf SK bagi pendataan magang yang sudah terverifikasi."
            />
          ) : (
            <div className="space-y-3">
              {items.map((sk) => {
                const isApproved = sk.statusPengesahan === "DISAHKAN";
                return (
                  <div
                    key={sk.id}
                    className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#09198F]">
                          {sk.nomorSk}
                        </span>
                        <StatusBadge tone={isApproved ? "success" : "warning"}>
                          {isApproved ? "Disahkan" : "Draf SK"}
                        </StatusBadge>
                        <StatusBadge tone="neutral">
                          {JENIS_SK_LABEL[sk.jenisSk]}
                        </StatusBadge>
                      </div>
                      <p className="text-sm font-bold text-brand-ink">
                        {sk.pendataan.mahasiswa.nama} ({sk.pendataan.mahasiswa.nim})
                      </p>
                      <p className="text-xs text-brand-muted">
                        {sk.pendataan.namaInstansi} · {sk.pendataan.posisi}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`/api/sks/${sk.id}/unduh`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-brand-ink transition hover:border-[#09198F] hover:text-[#09198F]"
                      >
                        Unduh PDF
                      </a>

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
            ? `Dokumen ${confirmApproveTarget.nomorSk} untuk ${confirmApproveTarget.pendataan.mahasiswa.nama} akan disahkan secara resmi.`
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
    </div>
  );
}
